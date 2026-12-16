import express from 'express';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const index = fileURLToPath(new URL('../dist/index.html', import.meta.url));
const assets = fileURLToPath(new URL('../dist/assets/', import.meta.url));

export function requireBuild() {
  if (!existsSync(index)) throw new Error('Missing dist/index.html. Run npm run build before starting production.');
}

export function productionMiddleware(app, vercel = false) {
  // Only the hosted function uses Vercel's single trusted forwarding hop.
  app.set('trust proxy', vercel ? 1 : 'loopback');
  app.use((req, res, next) => {
    res.set({
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer',
      'X-Frame-Options': 'DENY',
      'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
      'Content-Security-Policy': [
        "default-src 'self'", "script-src 'self'", "style-src 'self' 'unsafe-inline'",
        "font-src 'self' data:", "img-src 'self' data: blob:", "object-src 'none'",
        "frame-ancestors 'none'", "base-uri 'none'", "form-action 'self'",
      ].join('; '),
    });
    if (!req.secure && req.path !== '/api/health') {
      return res.status(400).json({ error: { code: 'HTTPS_REQUIRED', message: 'Use HTTPS to access CanvasX.' } });
    }
    next();
  });
  if (vercel) return; // Vercel serves the Vite output separately.
  app.use('/assets', express.static(assets, { index: false, redirect: false, immutable: true, maxAge: '1y' }));
  app.get(['/', '/login', '/register', '/dashboard', '/projects/:id'], (_req, res) => {
    res.set('Cache-Control', 'no-cache').sendFile(index);
  });
}
