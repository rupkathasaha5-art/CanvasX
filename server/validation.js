import { z } from 'zod';
import { validBlock } from '../shared/blocks.js';

const label = z.string().trim().min(1).max(100);
export const login = z.strictObject({
  email: z.string().trim().toLowerCase().max(254).pipe(z.email()),
  password: z.string().min(8).max(128),
});
export const registration = login.extend({ displayName: label });
export const profile = z.strictObject({
  displayName: label.optional(),
  bio: z.string().trim().max(2000).optional(),
}).refine(value => Object.keys(value).length > 0);

export const objectId = z.string().regex(/^[0-9a-f]{24}$/i);
const revision = z.int().nonnegative();
const key = /^[a-zA-Z_][a-zA-Z0-9_-]{0,99}$/;

// Apply structural limits even to unregistered blocks.
function validData(value, depth = 0) {
  if (depth > 12) return false;
  if (value === null || ['string', 'boolean'].includes(typeof value)) return true;
  if (typeof value === 'number') return Number.isFinite(value);
  if (Array.isArray(value)) return value.every(item => validData(item, depth + 1));
  return typeof value === 'object' && Object.entries(value).every(([name, item]) =>
    key.test(name) && !['__proto__', 'constructor', 'prototype'].includes(name)
    && validData(item, depth + 1));
}

const fields = z.custom(value => value !== null && typeof value === 'object'
  && !Array.isArray(value) && validData(value));
const block = z.strictObject({
  id: z.string().regex(/^[\w-]{1,100}$/),
  type: z.string().regex(key),
  content: fields,
  style: fields,
  layout: fields,
}).refine(validBlock);
const document = z.strictObject({
  schemaVersion: z.literal(1),
  blocks: z.array(block).max(500).refine(items =>
    new Set(items.map(item => item.id)).size === items.length),
});

export const newProject = z.strictObject({
  name: label,
  document: document.default(() => ({ schemaVersion: 1, blocks: [] })),
});
export const updateProject = z.strictObject({
  revision,
  name: label.optional(),
  document: document.optional(),
}).refine(value => value.name !== undefined || value.document !== undefined);
export const exportEvent = z.strictObject({ revision, format: z.enum(['html', 'zip']) });
