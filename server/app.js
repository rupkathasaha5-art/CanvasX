import express from 'express';
import session from 'express-session';
import { MongoStore } from 'connect-mongo';
import { ZodError } from 'zod';
import { accounts, cookieName } from './accounts.js';
import { projects } from './projects.js';
import { productionMiddleware } from './production.js';

export function createApp({ db, models, secret, production = false, vercel = false, images = null } = {}) {
  const app = express();
  app.disable('x-powered-by');
  if (production) productionMiddleware(app, vercel);
  app.get('/api/health', (_req, res) => {
    res.set('Cache-Control', 'no-store');
    if (db && db.readyState !== 1) return res.status(503).json({ status: 'unavailable' });
    res.json({ status: 'ok' });
  });
  if (db) {
    app.use('/api', (req, res, next) => {
      res.set('Cache-Control', 'no-store');
      // A cross-origin form can't set this header. Do not enable credentialed CORS.
      if (!['GET', 'HEAD'].includes(req.method)
        && (req.get('X-CanvasX') !== '1' || req.get('Sec-Fetch-Site') === 'cross-site')) {
        return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Expected a same-origin CanvasX request.' } });
      }
      next();
    }, express.json({ limit: '1mb' }), session({
      name: cookieName,
      secret,
      store: MongoStore.create({ client: db.getClient(), dbName: db.name }),
      resave: false,
      saveUninitialized: false,
      cookie: { httpOnly: true, sameSite: 'lax', secure: production, maxAge: 7 * 86400000 },
    }), accounts(models), projects(models, vercel, images));
  }
  app.use((_req, res) => res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Route not found.' } }));
  app.use((err, _req, res, next) => {
    if (res.headersSent) return next(err);
    if (err instanceof ZodError) {
      const field = err.issues[0].path.join('.') || 'request body';
      return res.status(400).json({ error: { code: 'INVALID_INPUT', message: 'Invalid ' + field + '.' } });
    }
    if (err.code === 11000) {
      return res.status(409).json({ error: { code: 'EMAIL_TAKEN', message: 'Email is already registered.' } });
    }
    if (err.type === 'entity.too.large') {
      return res.status(413).json({ error: { code: 'TOO_LARGE', message: 'Upload exceeds the size limit (' + (vercel ? 4 : 5) + ' MB per image, 1 MB per document).' } });
    }
    if (err.status >= 400 && err.status < 500) {
      return res.status(err.status).json({ error: { code: 'BAD_REQUEST', message: 'Invalid request.' } });
    }
    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Unable to complete the request.' } });
  });
  return app;
}
