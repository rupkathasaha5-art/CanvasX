import mongoose from 'mongoose';
import { mkdir } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { models } from './models.js';

export async function connectDatabase(uri, local = false, maxPoolSize = 100) {
  let instance;
  if (!uri) {
    if (!local) throw new Error('Set MONGODB_URI before starting the API.');
    const { MongoMemoryServer } = await import('mongodb-memory-server-core');
    const dbPath = join(homedir(), '.canvasx', 'mongo');
    await mkdir(dbPath, { recursive: true });
    instance = await MongoMemoryServer.create({
      instance: { dbPath, ip: '127.0.0.1', storageEngine: 'wiredTiger' },
    });
    uri = instance.getUri('canvasx');
  }

  const db = mongoose.createConnection();
  async function close() {
    await db.close();
    if (instance) await instance.stop({ doCleanup: false });
  }

  try {
    await db.openUri(uri, { serverSelectionTimeoutMS: 5000, maxPoolSize });
    const collections = models(db);
    await Promise.all(Object.values(collections).map(model => model.init()));
    return { db, models: collections, close };
  } catch {
    await close();
    throw new Error('MongoDB startup failed. Check the database URL, access and indexes.');
  }
}
