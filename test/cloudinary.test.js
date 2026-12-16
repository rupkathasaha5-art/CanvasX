import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { v2 as sdk } from 'cloudinary';
import { cloudinaryStorage } from '../server/cloudinary.js';

test('Cloudinary uses authenticated uploads, signed reads and idempotent deletion', async () => {
  assert.equal(cloudinaryStorage(''), null);
  assert.throws(() => cloudinaryStorage('invalid'), /CLOUDINARY_URL/);
  const id = 'canvasx/' + randomBytes(12).toString('hex');
  const bytes = Buffer.from('test image');
  const uploader = {
    async upload(chunk, options) {
      assert.equal(options.public_id, id);
      assert.equal(options.type, 'authenticated');
      assert.equal(options.overwrite, false);
      assert.deepEqual(chunk, bytes);
      return { public_id: id, type: 'authenticated', format: 'webp' };
    },
    async destroy(key, options) {
      assert.equal(key, id);
      assert.equal(options.type, 'authenticated');
      assert.ok(options.invalidate);
      return { result: 'not found' };
    },
  };
  const connection = 'cloudinary://123:' + randomBytes(24).toString('hex') + '@demo';
  const storage = cloudinaryStorage(connection, { uploader, url: sdk.url }, async (url, options) => {
    assert.match(url, /^https:\/\/res\.cloudinary\.com\/demo\/image\/authenticated\/s--/);
    assert.ok(url.includes(id + '.webp'));
    assert.equal(options.redirect, 'error');
    return new Response(bytes, { headers: { 'Content-Type': 'image/webp' } });
  });
  await storage.upload(id, bytes);
  assert.deepEqual(await storage.read(id), bytes);
  await storage.remove(id);
  await assert.rejects(cloudinaryStorage(connection, sdk, async () => new Response('unexpected')).read(id));
});
