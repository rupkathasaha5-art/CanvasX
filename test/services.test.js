import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { once } from 'node:events';
import { MongoMemoryServer } from 'mongodb-memory-server-core';
import { createApp } from '../server/app.js';
import { vercelHandler } from '../server/vercel.js';
import { createServer } from 'node:http';
import { connectDatabase } from '../server/database.js';
import sharp from 'sharp';
import { createBlock, imageLimit } from '../shared/blocks.js';

let mongo, database, server, url;
const secret = randomBytes(32).toString('hex');

async function startApi() {
  database = await connectDatabase(mongo.getUri('canvasx_test'));
  server = createApp({ ...database, secret }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  url = 'http://127.0.0.1:' + server.address().port + '/api';
}
async function stopApi() {
  if (server?.listening) {
    server.close();
    await once(server, 'close');
  }
  await database?.close();
}
before(async () => {
  mongo = await MongoMemoryServer.create();
  await startApi();
});
after(async () => {
  await stopApi();
  await mongo?.stop();
});

test('Vercel handler retries startup, reuses the pool and serves secure API requests', async t => {
  let attempts = 0;
  const uri = mongo.getUri('vercel_test');
  const handler = vercelHandler({ MONGODB_URI: uri, SESSION_SECRET: secret }, async (...args) => {
    if (++attempts === 1) throw new Error(secret);
    assert.deepEqual(args, [uri, false, 5]);
    const db = await connectDatabase(...args);
    t.after(() => db.close());
    return db;
  });
  const instance = createServer(handler).listen(0, '127.0.0.1');
  t.after(() => instance.close());
  await once(instance, 'listening');
  const base = 'http://127.0.0.1:' + instance.address().port + '/api';
  const failed = await fetch(base + '/health');
  assert.equal(failed.status, 503);
  assert.ok(!(await failed.text()).includes(secret));
  const headers = { 'X-Forwarded-Proto': 'https', 'X-CanvasX': '1', 'Content-Type': 'application/json' };
  const responses = await Promise.all(['/health','/projects'].map(path => fetch(base + path, { headers })));
  assert.deepEqual(responses.map(r => r.status), [200,401]);
  assert.equal(attempts, 2);
  const post = (path, data) => fetch(base + path, { method: 'POST', headers, body: JSON.stringify(data) });
  const registration = await post('/auth/register', { displayName: 'Ada', email: 'ada@example.com', password: randomBytes(16).toString('hex') });
  assert.equal(registration.status, 201);
  const cookie = registration.headers.get('set-cookie');
  assert.match(cookie, /Secure/);
  headers.cookie = cookie.split(';')[0];
  const created = await post('/projects', { name: 'Hosted test' });
  assert.equal(created.status, 201);
  const { _id } = await created.json();
  const upload = await fetch(base + '/projects/' + _id + '/images', {
    method: 'POST', headers: { ...headers, 'Content-Type': 'image/png' }, body: Buffer.alloc(4 * 1024 * 1024 + 1),
  });
  assert.equal(upload.status, 413);
  assert.match((await upload.json()).error.message, /4 MB/);
});

function client(cookie = '', base) {
  return {
    get cookie() { return cookie; },
    async request(method, path, expected, body, headers = {}) {
      const response = await fetch((base ?? url) + path, {
        method,
        headers: { cookie, 'X-CanvasX': '1', 'Content-Type': 'application/json', ...headers },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      const setCookie = response.headers.get('set-cookie');
      if (setCookie) cookie = setCookie.split(';')[0];
      const data = response.status === 204 ? null : await response.json();
      assert.equal(response.status, expected, method + ' ' + path + ' ' + (data?.error?.code ?? ''));
      if (expected >= 400) assert.ok(data.error.message);
      return { data, setCookie };
    },
  };
}
const password = randomBytes(16).toString('hex');
const credentials = name => ({ email: name + '@example.com', password });

test('private cloud uploads coexist with MongoDB assets and cleanup can be retried', async t => {
  const files = new Map();
  let offline = false, reads = 0;
  function check() { if (offline) throw new Error('private provider detail'); }
  const images = {
    async upload(id, data) { check(); files.set(id, data); },
    async read(id) { reads++; check(); return files.get(id); },
    async remove(id) { check(); files.delete(id); },
  };
  const app = createApp({ ...database, secret, images }).listen(0, '127.0.0.1');
  t.after(() => app.close());
  await once(app, 'listening');
  const base = 'http://127.0.0.1:' + app.address().port + '/api';
  const owner = client('', base), other = client('', base);
  for (const [user, name] of [[owner, 'cloud'], [other, 'outsider']]) {
    await user.request('POST', '/auth/register', 201, { ...credentials(name), displayName: name });
  }
  const project = (await owner.request('POST', '/projects', 201, { name: 'Cloud' })).data._id;
  const path = '/projects/' + project;
  const png = await sharp({ create: { width: 40, height: 40, channels: 3, background: 'blue' } }).png().toBuffer();
  const upload = endpoint => fetch(endpoint + path + '/images', {
    method: 'POST', headers: { cookie: owner.cookie, 'Content-Type': 'image/png', 'X-CanvasX': '1' }, body: png,
  });
  const get = (id, user = owner) => fetch(base + '/images/' + id, { headers: { cookie: user.cookie } });
  const old = await (await upload(url)).json();
  assert.equal((await get(old.id)).status, 200);
  assert.equal(reads, 0);
  offline = true;
  const failure = await upload(base);
  assert.equal(failure.status, 503);
  assert.doesNotMatch(await failure.text(), /private provider detail/);
  assert.equal(await database.models.Asset.countDocuments({ project }), 1);
  offline = false;
  const { id } = await (await upload(base)).json();
  const stored = await database.models.Asset.findById(id).select('+bytes');
  assert.equal(stored.bytes, undefined);
  assert.equal(stored.cloudinaryId, 'canvasx/' + id);
  assert.equal((await get(id, other)).status, 404);
  assert.equal(reads, 0);
  const image = await get(id);
  assert.equal((await sharp(Buffer.from(await image.arrayBuffer())).metadata()).format, 'webp');
  await other.request('DELETE', path, 404);
  assert.equal(files.size, 1);
  offline = true;
  assert.equal((await get(id)).status, 503);
  await owner.request('DELETE', path, 503);
  assert.equal(files.size, 1);
  offline = false;
  await owner.request('DELETE', path, 204);
  assert.equal(files.size, 0);
  assert.equal(await database.models.Asset.countDocuments({ project }), 0);
});

test('uploaded images are validated, optimized, bound to their project and deleted with it', async () => {
  const owner = client();
  const stranger = client();
  await owner.request('POST', '/auth/register', 201, { ...credentials('images'), displayName: 'Images' });
  await stranger.request('POST', '/auth/register', 201, { ...credentials('visitor'), displayName: 'Visitor' });
  const path = async user => '/projects/' + (await user.request('POST', '/projects', 201, { name: 'Photos' })).data._id;
  const project = await path(owner);
  const upload = (body, type = 'image/png', cookie = owner.cookie) => fetch(url + project + '/images', {
    method: 'POST', headers: { cookie, 'Content-Type': type, 'X-CanvasX': '1' }, body,
  });
  const png = await sharp({ create: { width: 2200, height: 160, channels: 3, background: '#559944' } }).png().toBuffer();
  assert.equal((await upload(png, 'image/png', stranger.cookie)).status, 404);
  assert.equal((await upload(png, 'image/png', '')).status, 401);
  assert.equal((await upload('invalid')).status, 400);
  assert.equal((await upload(png, 'image/jpeg')).status, 400);
  assert.equal((await upload(Buffer.alloc(imageLimit + 1))).status, 413);
  const response = await upload(png);
  assert.equal(response.status, 201);
  const { id } = await response.json();
  const image = user => fetch(url + '/images/' + id, { headers: { cookie: user.cookie } });
  assert.equal((await image(stranger)).status, 404);
  const result = await image(owner);
  assert.equal(result.headers.get('content-type'), 'image/webp');
  assert.equal((await sharp(Buffer.from(await result.arrayBuffer())).metadata()).width, 2048);
  const hero = createBlock('hero');
  hero.content.photo = { id, width: 80, alt: 'Forest', align: 'center' };
  const edit = { revision: 0, document: { schemaVersion: 1, blocks: [hero] } };
  await stranger.request('PATCH', await path(stranger), 400, edit);
  await owner.request('PATCH', await path(owner), 400, edit);
  await owner.request('PATCH', project, 200, edit);
  await owner.request('DELETE', project, 204);
  assert.equal((await image(owner)).status, 404);
});

test('registration, profile, session persistence, rotation and revocation', async () => {
  const user = client();
  const account = { ...credentials('Ada'), displayName: ' Ada ' };
  const { data, setCookie } = await user.request('POST', '/auth/register', 201, account);
  assert.equal(data.email, 'ada@example.com');
  assert.equal(data.displayName, 'Ada');
  assert.equal('passwordHash' in data, false);
  assert.match(setCookie, /HttpOnly/);
  assert.match(setCookie, /SameSite=Lax/);
  assert.match(setCookie, /Expires=/);
  const stored = await database.models.User.findById(data.id).select('+passwordHash');
  assert.match(stored.passwordHash, /^\$argon2id\$/);
  await client().request('POST', '/auth/register', 409, { ...account, email: data.email });
  await user.request('PATCH', '/me', 400, { passwordHash: 'new' });
  await user.request('PATCH', '/me', 200, { displayName: 'Ada L.', bio: 'Mathematician' });
  await stopApi();
  await startApi();
  assert.equal((await user.request('GET', '/me', 200)).data.bio, 'Mathematician');
  const old = client(user.cookie);
  await user.request('POST', '/auth/login', 200, credentials('ada'));
  assert.notEqual(user.cookie, old.cookie);
  await old.request('GET', '/me', 401);
  const saved = client(user.cookie);
  await user.request('POST', '/auth/logout', 204);
  await saved.request('GET', '/me', 401);
  await user.request('POST', '/auth/login', 401, { ...credentials('ada'), password: 'wrong-password' });
  const result = await user.request('POST', '/auth/login', 200, credentials('ada'));
  assert.equal(result.data.displayName, 'Ada L.');
});

test('writes require the custom header and valid fields, private endpoints require a session', async () => {
  const guest = client();
  await guest.request('POST', '/auth/register', 403, {}, { 'X-CanvasX': '' });
  await guest.request('POST', '/auth/register', 400, { email: 'invalid', password: 'short' });
  for (const path of ['/me', '/projects', '/exports', '/projects/123']) {
    await guest.request('GET', path, 401);
  }
  await guest.request('POST', '/projects', 401, { name: 'Example' });
  const bad = await fetch(url + '/auth/login', {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'X-CanvasX': '1' }, body: '{',
  });
  assert.equal(bad.status, 400);
  assert.equal((await bad.json()).error.code, 'BAD_REQUEST');
});

test('project revisions, documents and export history are private and survive login', async () => {
  const owner = client();
  const other = client();
  await owner.request('POST', '/auth/register', 201, { ...credentials('owner'), displayName: 'Owner' });
  await other.request('POST', '/auth/register', 201, { ...credentials('other'), displayName: 'Other' });
  await owner.request('POST', '/projects', 400, { name: '  ' });
  await owner.request('GET', '/projects/invalid', 400);
  const { data: project } = await owner.request('POST', '/projects', 201, { name: 'Draft' });
  const path = '/projects/' + project._id;
  assert.deepEqual(project.document, { schemaVersion: 1, blocks: [] });
  const document = { schemaVersion: 1, blocks: [
    { id: 'a', type: 'example', content: { entries: ['One', 'Two'] }, style: {}, layout: {} },
  ] };
  await owner.request('PATCH', path, 400, { revision: 0, owner: 'changed' });
  const edits = await Promise.all(['A', 'B'].map(name => fetch(url + path, {
    method: 'PATCH', headers: { cookie: owner.cookie, 'X-CanvasX': '1', 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, document, revision: 0 }),
  })));
  assert.deepEqual(edits.map(response => response.status).sort(), [200, 409]);
  const updated = await edits.find(response => response.ok).json();
  assert.equal(updated.revision, 1);
  const event = { revision: 1, format: 'html' };
  await owner.request('POST', path + '/exports', 400, { ...event, format: 'exe' });
  await owner.request('POST', path + '/exports', 409, { ...event, revision: 0 });
  const { data: record } = await owner.request('POST', path + '/exports', 201, event);
  const snapshot = '/exports/' + record._id + '/snapshot';
  assert.equal(record.downloadable, true);
  assert.equal('snapshot' in record, false);
  await client().request('GET', snapshot, 401);
  await other.request('GET', snapshot, 404);
  for (const route of ['/projects', '/exports']) {
    assert.deepEqual((await other.request('GET', route, 200)).data, []);
  }
  await other.request('GET', path, 404);
  await other.request('PATCH', path, 404, { revision: 1, name: 'Other' });
  await other.request('GET', path + '/exports', 404);
  await other.request('POST', path + '/exports', 404, event);
  await other.request('DELETE', path, 404);
  await owner.request('POST', '/auth/logout', 204);
  await owner.request('POST', '/auth/login', 200, credentials('owner'));
  assert.deepEqual((await owner.request('GET', path, 200)).data.document, document);
  const [summary] = (await owner.request('GET', '/projects', 200)).data;
  assert.equal(summary.name, updated.name);
  assert.deepEqual(summary.preview, ['example']);
  assert.equal('document' in summary, false);
  assert.equal((await owner.request('GET', path + '/exports', 200)).data[0].format, 'html');
  await owner.request('PATCH', path, 200, { revision: 1, name: 'Updated', document: { schemaVersion: 1, blocks: [] } });
  assert.deepEqual((await owner.request('GET', snapshot, 200)).data, { name: updated.name, document });
  assert.equal('snapshot' in (await owner.request('GET', '/exports', 200)).data[0], false);
  await owner.request('DELETE', path, 204);
  await owner.request('GET', snapshot, 404);
  await owner.request('GET', path, 404);
  assert.deepEqual((await owner.request('GET', '/exports', 200)).data, []);
});
