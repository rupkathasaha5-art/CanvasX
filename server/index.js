import { createApp } from './app.js';
import { connectDatabase } from './database.js';
import { once } from 'node:events';

const port = Number(process.env.PORT || 3001);
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('PORT must be an integer between 1 and 65535');
const secret = process.env.SESSION_SECRET;
if (!secret || secret.length < 32 || secret === 'replace-with-a-long-random-secret') {
  throw new Error('Set SESSION_SECRET to a private random value of at least 32 characters.');
}
const production = process.env.NODE_ENV === 'production';
const local = !production && process.argv.includes('--dev');
const database = await connectDatabase(process.env.MONGODB_URI, local);
const app = createApp({ ...database, secret, production });
const server = app.listen(port, local ? '127.0.0.1' : undefined);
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
