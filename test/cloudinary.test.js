import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import https from 'node:https';
import { Readable, Writable } from 'node:stream';
import sharp from 'sharp';
import { v2 as sdk } from 'cloudinary';
import { cloudinaryStorage, uploadFailure } from '../server/cloudinary.js';

test('upload diagnostics distinguish provider failures without copying provider details', () => {
  for (const [http_code, expected] of [[401, /authentication/], [403, /permission/], [420, /limit/],
    [429, /limit/], [499, /timed out/], [400, /rejected/], [500, /try again/]]) {
    const message = uploadFailure({ http_code, message: 'private details' });
    assert.match(message, expected);
    assert.doesNotMatch(message, /private details/);
  }
  assert.match(uploadFailure({ error: { http_code: 499 } }), /timed out/);
  assert.match(uploadFailure({ message: 'Invalid Signature private details' }), /authentication/);
});

test('real SDK sends a signed authenticated multipart WebP without exposing credentials', async t => {
  const bytes = await sharp({ create: { width: 3, height: 3, channels: 3, background: 'green' } }).webp().toBuffer();
  const id = 'canvasx/' + randomBytes(12).toString('hex');
  const secret = randomBytes(24).toString('hex');
  let request;
  const parts = [];
  t.mock.method(https, 'request', (options, callback) => {
    request = options;
    const stream = new Writable({
      write(chunk, _encoding, done) { parts.push(chunk); done(); },
      final(done) {
        const response = Readable.from([JSON.stringify({ public_id: id, type: 'authenticated', format: 'webp' })]);
        response.statusCode = 200;
        callback(response);
        done();
      },
    });
    stream.setTimeout = () => {};
    return stream;
  });
  await cloudinaryStorage('cloudinary://123:' + secret + '@demo').upload(id, bytes);
  assert.equal(request.hostname, 'api.cloudinary.com');
  assert.equal(request.path, '/v1_1/demo/image/upload');
  const body = Buffer.concat(parts);
  assert.ok(!body.includes(secret));
  const form = await new Response(body, { headers: request.headers }).formData();
  assert.equal(form.get('type'), 'authenticated');
  assert.equal(form.get('public_id'), id);
  assert.equal(form.get('api_key'), '123');
  assert.match(form.get('signature'), /^[a-f0-9]{64}$/);
  assert.equal(form.get('file').name, 'image.webp');
  assert.equal(form.get('file').type, 'image/webp');
  assert.deepEqual(Buffer.from(await form.get('file').arrayBuffer()), bytes);
});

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
      assert.deepEqual(Buffer.from(await chunk.arrayBuffer()), bytes);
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
