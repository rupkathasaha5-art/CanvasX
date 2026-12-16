import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { once } from 'node:events';
import { createApp } from '../server/app.js';
import { readConfig } from '../server/config.js';

test('production requires an explicit database and a non-placeholder secret', () => {
  const env = {
    NODE_ENV: 'production', MONGODB_URI: 'mongodb://127.0.0.1/canvasx_test',
    SESSION_SECRET: randomBytes(32).toString('hex'),
  };
  assert.equal(readConfig(env).production, true);
  assert.throws(() => readConfig(env, true), /npm start/);
  for (const secret of ['', ' '.repeat(32), 'replace-with-a-long-random-secret']) {
    assert.throws(() => readConfig({ ...env, SESSION_SECRET: secret }), /SESSION_SECRET/);
  }
  for (const uri of ['', 'https://invalid.example']) {
    assert.throws(() => readConfig({ ...env, MONGODB_URI: uri }), /MONGODB_URI/);
  }
  assert.throws(() => readConfig({ ...env, PORT: '65536' }), /PORT/);
  assert.equal(readConfig({ SESSION_SECRET: env.SESSION_SECRET }, true).uri, undefined);
});

test('production rejects non-HTTPS application requests but permits local health checks', async t => {
  const server = createApp({ production: true }).listen(0, '127.0.0.1');
  t.after(() => server.close());
  await once(server, 'listening');
  const base = 'http://127.0.0.1:' + server.address().port;
  const response = await fetch(base + '/api/auth/login', { method: 'POST' });
  assert.equal(response.status, 400);
  assert.equal((await response.json()).error.code, 'HTTPS_REQUIRED');
  assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
  assert.equal((await fetch(base + '/api/health')).status, 200);
});
