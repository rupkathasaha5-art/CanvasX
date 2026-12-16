import { createApp } from './app.js';
import { readConfig } from './config.js';
import { connectDatabase } from './database.js';

export function vercelHandler(env, connect = connectDatabase) {
  // Concurrent cold requests share one connection pool. Retry failed starts.
  let pending;
  async function initialize() {
    const { uri, secret, images } = readConfig({ ...env, NODE_ENV: 'production' });
    const database = await connect(uri, false, 5);
    return createApp({ ...database, secret, images, production: true, vercel: true });
  }
  return async function handler(req, res) {
    let app;
    try {
      pending ??= initialize().catch(error => {
        pending = undefined;
        throw error;
      });
      app = await pending;
    } catch {
      res.writeHead(503, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify({ error: { code: 'UNAVAILABLE', message: 'Service temporarily unavailable.' } }));
      return;
    }
    return app(req, res);
  };
}
