import assert from 'node:assert/strict';
import { test } from 'node:test';

import { buildSeed } from '../src/lib/data/seed';
import { driverEarnings, tripStatuses } from '../src/lib/deliveries';
import { breakdownOf } from '../src/lib/deliveries';

const NOW = Date.parse('2026-11-20T10:00:00Z');
const seed = buildSeed(NOW);

test('every id is unique', () => {
  for (const list of [seed.reviews, seed.deliveries, seed.payments, seed.payouts]) {
    const ids = list.map((item) => item.id);
    assert.equal(new Set(ids).size, ids.length);
  }
});

test('each delivery history matches its status, in order, and is never in the future', () => {
  for (const d of seed.deliveries) {
    const reached = tripStatuses.indexOf(d.status);
    assert.deepEqual(
      d.history.map((e) => e.status),
      tripStatuses.slice(0, reached + 1),
      d.id,
    );
    for (let i = 1; i < d.history.length; i++)
      assert.ok(Date.parse(d.history[i].at) >= Date.parse(d.history[i - 1].at), d.id);
    assert.ok(Date.parse(d.history[d.history.length - 1].at) <= NOW, d.id);
  }
});

test('proof, tip and rating only exist when their step has been reached', () => {
  for (const d of seed.deliveries) {
    const delivered = tripStatuses.indexOf(d.status) >= tripStatuses.indexOf('delivered');
    assert.equal(d.hasProofPhoto, delivered, d.id);
    if (d.status !== 'completed') {
      assert.equal(d.tip, undefined, d.id);
      assert.equal(d.rating, undefined, d.id);
    }
    if (d.pickupConfirmedAt)
      assert.ok(tripStatuses.indexOf(d.status) >= tripStatuses.indexOf('in-transit'), d.id);
  }
});

test('ratings are 1 to 5 and the mix of statuses is varied enough to be useful', () => {
  for (const d of seed.deliveries)
    if (d.rating) assert.ok(d.rating.stars >= 1 && d.rating.stars <= 5, d.id);
  for (const status of tripStatuses)
    assert.ok(seed.deliveries.some((d) => d.status === status), status);
});

test('a driver’s earnings are their fare plus tip, never the fees', () => {
  const tipped = seed.deliveries.find((d) => d.tip);
  assert.ok(tipped);
  assert.equal(driverEarnings(tipped), tipped.driverFare + tipped.tip!);
  // The customer pays more than the driver's fare, because of fees and tax.
  // The tip is a separate payment, so it is not part of that total.
  assert.ok(breakdownOf(tipped).total > tipped.driverFare);
});

test('decided registrations have who, when and, if rejected, why', () => {
  for (const r of seed.reviews) {
    if (r.status === 'pending') {
      assert.equal(r.decidedAt, undefined, r.id);
      continue;
    }
    assert.ok(r.decidedAt && r.decidedBy, r.id);
    assert.ok(Date.parse(r.decidedAt!) >= Date.parse(r.submittedAt), r.id);
    assert.equal(Boolean(r.reason), r.status === 'rejected', r.id);
  }
  assert.ok(seed.reviews.some((r) => r.status === 'pending'));
  assert.ok(seed.reviews.some((r) => r.status === 'approved'));
  assert.ok(seed.reviews.some((r) => r.status === 'rejected'));
});

test('phone numbers follow the Rwandan format', () => {
  const phones = [
    ...seed.deliveries.flatMap((d) => [d.customer.phone, d.driver.phone]),
    ...seed.reviews.map((r) => r.phone),
  ];
  for (const phone of phones) assert.match(phone, /^\+2507[2389]\d{7}$/, phone);
});

test('every delivery points to a real customer and a real driver account', () => {
  const customerIds = new Set(seed.customers.map((c) => c.id));
  const driverIds = new Set(seed.drivers.map((d) => d.id));
  for (const d of seed.deliveries) {
    assert.ok(customerIds.has(d.customer.id), d.id);
    assert.ok(driverIds.has(d.driver.id), d.id);
    const customer = seed.customers.find((c) => c.id === d.customer.id)!;
    assert.equal(customer.name, d.customer.name, d.id);
    assert.equal(customer.phone, d.customer.phone, d.id);
  }
});

test('people ids are unique, suspended accounts have a reason, and phones are valid', () => {
  for (const list of [seed.customers, seed.drivers, seed.merchants]) {
    assert.equal(new Set(list.map((p) => p.id)).size, list.length);
    for (const p of list) {
      assert.match(p.phone, /^\+2507[2389]\d{7}$/, p.id);
      assert.equal(p.status === 'suspended', Boolean(p.suspension), p.id);
      if (p.suspension) assert.ok(p.suspension.reason.length >= 5 && p.suspension.by, p.id);
    }
  }
  assert.ok(seed.customers.some((p) => p.status === 'suspended'));
  assert.ok(seed.drivers.some((p) => p.status === 'suspended'));
  assert.ok(seed.merchants.some((p) => p.status === 'suspended'));
  assert.ok(seed.drivers.filter((d) => d.status === 'suspended').every((d) => !d.online));
});

test('approved registrations have their account, and rejected ones do not', () => {
  for (const r of seed.reviews.filter((x) => x.status === 'approved' && x.kind !== 'driver'))
    assert.ok(seed.merchants.some((m) => m.fromReview === r.id), r.id);
  for (const r of seed.reviews.filter((x) => x.status === 'rejected'))
    assert.ok(!seed.merchants.some((m) => m.fromReview === r.id), r.id);
});

test('the audit history is in order and matches the decisions already made', () => {
  const times = seed.audit.map((e) => Date.parse(e.at));
  assert.deepEqual(times, [...times].sort((a, b) => a - b));
  assert.equal(new Set(seed.audit.map((e) => e.id)).size, seed.audit.length);
  const decided = seed.reviews.filter((r) => r.status !== 'pending');
  for (const r of decided)
    assert.ok(seed.audit.some((e) => e.targetId === r.id && e.action === (r.status === 'approved' ? 'review.approve' : 'review.reject')), r.id);
});

test('demo staff exist only when asked for, one for each non-owner role', () => {
  assert.equal(seed.staff.length, 0);
  const demo = buildSeed(NOW, { demoStaff: true });
  assert.deepEqual(demo.staff.map((a) => a.role).sort(), ['finance', 'reviewer', 'support']);
  for (const a of demo.staff) assert.ok(a.passwordHash.startsWith('scrypt$') && a.active);
});
