import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  SESSION_HOURS,
  createSessionToken,
  readSessionToken,
} from '../src/lib/session';

const SECRET = 'test-secret-that-is-long-enough';
const NOW = Date.parse('2026-11-20T10:00:00Z');
const admin = { id: 'owner', email: 'admin@rides.test', name: 'Rides Admin' };

test('a fresh token gives back the admin who signed in', () => {
  const token = createSessionToken(admin, SECRET, NOW);
  assert.deepEqual(readSessionToken(token, SECRET, NOW + 60_000), admin);
});

test('a token stops working after its lifetime', () => {
  const token = createSessionToken(admin, SECRET, NOW);
  const lifetime = SESSION_HOURS * 3_600_000;
  assert.ok(readSessionToken(token, SECRET, NOW + lifetime - 1));
  assert.equal(readSessionToken(token, SECRET, NOW + lifetime), undefined);
});

test('a token signed with another secret is rejected', () => {
  const token = createSessionToken(admin, 'another-secret-entirely', NOW);
  assert.equal(readSessionToken(token, SECRET, NOW), undefined);
});

test('editing the token invalidates it', () => {
  const token = createSessionToken(admin, SECRET, NOW);
  const [, signature] = token.split('.');
  const forged = Buffer.from(
    JSON.stringify({ ...admin, id: 'STF-9', name: 'Someone Else', exp: NOW + 1e9 }),
  ).toString('base64url');
  assert.equal(readSessionToken(`${forged}.${signature}`, SECRET, NOW), undefined);
  assert.equal(readSessionToken(`${token}x`, SECRET, NOW), undefined);
});

test('missing or malformed tokens are rejected without throwing', () => {
  for (const bad of [undefined, '', 'abc', 'a.b.c', '.', 'a.', '.b', '{"x":1}'])
    assert.equal(readSessionToken(bad, SECRET, NOW), undefined, String(bad));
});
