import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  MAX_REASON_LENGTH,
  decideReview,
  type DecisionResult,
} from '../src/lib/reviews';
import type { Review } from '../src/lib/types';

const NOW = '2026-11-20T10:00:00.000Z';
const pending: Review = {
  id: 'REV-1',
  kind: 'shop',
  name: 'Umucyo Electronics',
  applicant: 'Aimable',
  phone: '+250788300001',
  address: 'Kimironko',
  submittedAt: '2026-11-17T10:00:00.000Z',
  status: 'pending',
};

const must = (r: DecisionResult) => {
  assert.ok(r.ok, r.ok ? '' : r.error);
  return r.review;
};
const error = (r: DecisionResult) => (r.ok ? '' : r.error);

test('approving records who decided and when', () => {
  const r = must(decideReview(pending, 'approve', 'Rides Admin', '', NOW));
  assert.equal(r.status, 'approved');
  assert.equal(r.decidedBy, 'Rides Admin');
  assert.equal(r.decidedAt, NOW);
  assert.equal(r.reason, undefined);
});

test('approving ignores any reason that was typed', () => {
  const r = must(decideReview(pending, 'approve', 'Rides Admin', 'typed by mistake', NOW));
  assert.equal(r.reason, undefined);
});

test('a rejection must say why', () => {
  for (const reason of ['', '   ', 'no'])
    assert.match(
      error(decideReview(pending, 'reject', 'Rides Admin', reason, NOW)),
      /at least 5 characters/,
      JSON.stringify(reason),
    );
});

test('a rejection keeps its reason, trimmed', () => {
  const r = must(
    decideReview(pending, 'reject', 'Rides Admin', '  Licence photo is blurry.  ', NOW),
  );
  assert.equal(r.status, 'rejected');
  assert.equal(r.reason, 'Licence photo is blurry.');
});

test('a reason has a maximum length', () => {
  const ok = 'x'.repeat(MAX_REASON_LENGTH);
  assert.ok(decideReview(pending, 'reject', 'Rides Admin', ok, NOW).ok);
  assert.match(
    error(decideReview(pending, 'reject', 'Rides Admin', ok + 'x', NOW)),
    /under 300/,
  );
});

test('a registration that was already decided cannot be decided again', () => {
  const approved = must(decideReview(pending, 'approve', 'A', '', NOW));
  assert.equal(
    error(decideReview(approved, 'reject', 'B', 'Changed my mind', NOW)),
    'This registration was already approved.',
  );
  const rejected = must(decideReview(pending, 'reject', 'A', 'Not enough detail', NOW));
  assert.equal(
    error(decideReview(rejected, 'approve', 'B', '', NOW)),
    'This registration was already rejected.',
  );
});

test('a decision needs a signed-in admin', () => {
  assert.match(error(decideReview(pending, 'approve', '  ', '', NOW)), /Sign in again/);
});

test('deciding never changes the registration it was given', () => {
  const snapshot = JSON.stringify(pending);
  decideReview(pending, 'approve', 'Rides Admin', '', NOW);
  assert.equal(JSON.stringify(pending), snapshot);
});
