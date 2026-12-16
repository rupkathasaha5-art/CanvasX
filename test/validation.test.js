import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newProject, updateProject, registration } from '../server/validation.js';

test('rejects ambiguous block identities, unsafe keys and unknown document versions', () => {
  const block = { id: '1', type: 'example', content: {}, style: {}, layout: {} };
  const valid = document => newProject.safeParse({ name: 'Draft', document }).success;
  assert.equal(valid({ schemaVersion: 2, blocks: [] }), false);
  assert.equal(valid({ schemaVersion: 1, blocks: [block, block] }), false);
  for (const content of [{ $set: {} }, { nested: [{ constructor: {} }] }, null, ['bad']]) {
    assert.equal(valid({ schemaVersion: 1, blocks: [{ ...block, content }] }), false);
  }
});

test('requires a revision and an edit and rejects mass assignment', () => {
  for (const payload of [{ name: 'Title' }, { revision: 1 }, { revision: -1, name: 'Title' },
    { revision: 0, name: 'Title', owner: 'other' }]) {
    assert.equal(updateProject.safeParse(payload).success, false);
  }
  const account = { email: 'user@example.org', displayName: 'User', password: 'short' };
  assert.equal(registration.safeParse(account).success, false);
  assert.equal(registration.safeParse({ ...account, password: 'a'.repeat(129) }).success, false);
});
