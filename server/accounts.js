import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import argon2 from 'argon2';
import { promisify } from 'node:util';
import { login, profile, registration } from './validation.js';

export const cookieName = 'canvasx.sid';

function publicUser({ _id, displayName, email, bio }) {
  return { id: _id, displayName, email, bio };
}

async function signIn(req, res, user, status) {
  await promisify(req.session.regenerate.bind(req.session))();
  req.session.userId = user.id;
  await promisify(req.session.save.bind(req.session))();
  res.status(status).json(publicUser(user));
}

export function accounts({ User }) {
  const router = Router();
  const limit = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 20,
    skipSuccessfulRequests: true,
    message: { error: { code: 'RATE_LIMIT', message: 'Too many attempts. Try again later.' } },
  });

  router.post('/auth/register', limit, async (req, res) => {
    const { email, displayName, password } = registration.parse(req.body);
    const passwordHash = await argon2.hash(password, { type: argon2.argon2id });
    const user = await User.create({ email, displayName, passwordHash });
    await signIn(req, res, user, 201);
  });

  router.post('/auth/login', limit, async (req, res) => {
    const { email, password } = login.parse(req.body);
    const user = await User.findOne({ email }).select('+passwordHash');
    if (!user || !await argon2.verify(user.passwordHash, password)) {
      return res.status(401).json({ error: { code: 'LOGIN_FAILED', message: 'Invalid email or password.' } });
    }
    await signIn(req, res, user, 200);
  });

  router.use(async (req, res, next) => {
    const id = req.session.userId;
    if (id) req.user = await User.findById(id);
    if (!req.user) {
      return res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Please sign in.' } });
    }
    next();
  });

  router.post('/auth/logout', async (req, res) => {
    await promisify(req.session.destroy.bind(req.session))();
    res.clearCookie(cookieName).sendStatus(204);
  });
  router.get('/me', (req, res) => res.json(publicUser(req.user)));
  router.patch('/me', async (req, res) => {
    req.user.set(profile.parse(req.body));
    await req.user.save();
    res.json(publicUser(req.user));
  });
  return router;
}
