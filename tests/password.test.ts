import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  MAX_PASSWORD_LENGTH,
  MIN_PASSWORD_LENGTH,
  hashPassword,
  passwordProblem,
  verifyPassword,
} from '../src/lib/password';

test('a password checks out against its own hash', () => {
  const hash = hashPassword('correct horse battery');
  assert.equal(verifyPassword('correct horse battery', hash), true);
  assert.equal(verifyPassword('correct horse batterz', hash), false);
  assert.equal(verifyPassword('', hash), false);
});

test('the hash never contains the password', () => {
  assert.ok(!hashPassword('correct horse battery').includes('correct'));
});

test('the same password gets a different hash each time', () => {
  assert.notEqual(hashPassword('same password here'), hashPassword('same password here'));
});

test('a damaged or foreign hash is simply wrong, not a crash', () => {
  for (const bad of ['', 'plain', 'scrypt$', 'scrypt$a$b$c', 'bcrypt$a$b', 'scrypt$%%$%%'])
    assert.equal(verifyPassword('anything at all', bad), false, bad);
});

test('passwords must be long enough, not too long, and not one repeated character', () => {
  assert.equal(passwordProblem('x'.repeat(MIN_PASSWORD_LENGTH - 1)), `Use at least ${MIN_PASSWORD_LENGTH} characters.`);
  assert.equal(passwordProblem('a-good-password-1'), undefined);
  assert.equal(passwordProblem('x'.repeat(MAX_PASSWORD_LENGTH + 1)), `Use at most ${MAX_PASSWORD_LENGTH} characters.`);
  assert.equal(passwordProblem('aaaaaaaaaaaa'), 'Do not repeat one character.');
});
