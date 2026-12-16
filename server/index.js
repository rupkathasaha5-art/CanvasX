import { createApp } from './app.js';
import { connectDatabase } from './database.js';
import { once } from 'node:events';
import { readConfig } from './config.js';
import { requireBuild } from './production.js';

const local = process.argv.includes('--dev');
const { port, secret, production, uri, images } = readConfig(process.env, local);
if (production) requireBuild();
const database = await connectDatabase(uri, local);
const app = createApp({ ...database, secret, production, images });
const server = app.listen(port, '127.0.0.1');
try {
  await once(server, 'listening');
  console.log(`CanvasX API listening on ${port}`);
} catch (error) {
  await database.close();
  throw error;
}

function shutdown() {
  server.close(() => database.close());
}
process.once('SIGINT', shutdown);
process.once('SIGTERM', shutdown);
