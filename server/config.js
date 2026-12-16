import { cloudinaryStorage } from './cloudinary.js';

export function readConfig(env, dev = false) {
  const port = Number(env.PORT || 3001);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT must be an integer between 1 and 65535.');
  }
  const secret = env.SESSION_SECRET;
  if (!secret || secret.trim().length < 32 || secret.trim() === 'replace-with-a-long-random-secret') {
    throw new Error('Set SESSION_SECRET to a private random value of at least 32 characters.');
  }
  const production = env.NODE_ENV === 'production';
  const uri = env.MONGODB_URI?.trim();
  if (production && dev) throw new Error('Use npm start in production.');
  if (!uri && !dev) throw new Error('Set MONGODB_URI before starting the API.');
  if (uri && !/^mongodb(?:\+srv)?:\/\//.test(uri)) throw new Error('Invalid MONGODB_URI scheme.');
  return { port, secret, production, uri, images: cloudinaryStorage(env.CLOUDINARY_URL) };
}
