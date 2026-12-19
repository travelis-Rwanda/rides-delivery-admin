import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  LOCK_MS,
  MAX_ATTEMPTS,
  WINDOW_MS,
  clearFailures,
  keyFor,
  lockedFor,
  minutesText,
  recordFailure,
  type Attempts,
} from '../src/lib/ratelimit';

const NOW = 1_800_000_000_000;
const fail = (a: Attempts, key: string, times: number, at = NOW) => {
  for (let i = 0; i < times; i++) a = recordFailure(a, key, at + i * 1000);
  return a;
};

test('a few wrong tries are allowed', () => {
  const a = fail({}, 'x@y.rw', MAX_ATTEMPTS - 1);
  assert.equal(lockedFor(a, 'x@y.rw', NOW + 10_000), 0);
});

test('the fifth wrong try locks the email for fifteen minutes', () => {
  const a = fail({}, 'x@y.rw', MAX_ATTEMPTS);
  const lockedAt = NOW + (MAX_ATTEMPTS - 1) * 1000;
  assert.equal(lockedFor(a, 'x@y.rw', lockedAt + 1), LOCK_MS - 1);
  assert.equal(lockedFor(a, 'x@y.rw', lockedAt + LOCK_MS), 0);
});

test('one email being locked does not lock another', () => {
  const a = fail({}, 'x@y.rw', MAX_ATTEMPTS);
  assert.equal(lockedFor(a, 'someone@else.rw', NOW + 5000), 0);
});

test('old failures are forgotten after the window', () => {
  let a = fail({}, 'x@y.rw', MAX_ATTEMPTS - 1);
  a = recordFailure(a, 'x@y.rw', NOW + WINDOW_MS + 5000);
  assert.equal(a['x@y.rw'].count, 1);
  assert.equal(lockedFor(a, 'x@y.rw', NOW + WINDOW_MS + 6000), 0);
});

test('a successful sign-in clears the failures', () => {
  const a = fail({}, 'x@y.rw', 3);
  assert.deepEqual(clearFailures(a, 'x@y.rw'), {});
  assert.equal(clearFailures({}, 'x@y.rw') !== undefined, true);
});

test('recording a failure never changes the list it was given', () => {
  const a: Attempts = {};
  recordFailure(a, 'x@y.rw', NOW);
  assert.deepEqual(a, {});
});

test('emails are compared without regard to case or spaces', () => {
  assert.equal(keyFor('  Admin@Rides.TEST '), 'admin@rides.test');
  const a = fail({}, keyFor('Admin@Rides.test'), MAX_ATTEMPTS);
  assert.ok(lockedFor(a, keyFor(' ADMIN@rides.test'), NOW + 5000) > 0);
});

test('the wait is told in whole minutes, rounded up', () => {
  assert.equal(minutesText(1000), '1 minute');
  assert.equal(minutesText(61_000), '2 minutes');
  assert.equal(minutesText(LOCK_MS), '15 minutes');
});
