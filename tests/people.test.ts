import assert from 'node:assert/strict';
import { test } from 'node:test';

import { driverFromReview, merchantFromReview } from '../src/lib/accounts';
import { buildSeed } from '../src/lib/data/seed';
import {
  MAX_SUSPENSION_REASON,
  customerStats,
  driverStats,
  filterPeople,
  parsePeopleFilter,
  reactivate,
  suspend,
  suspensionBlock,
} from '../src/lib/people';
import type { Customer, Review } from '../src/lib/types';

const NOW_MS = Date.parse('2026-11-20T10:00:00Z');
const NOW = new Date(NOW_MS).toISOString();
const seed = buildSeed(NOW_MS);

const customer: Customer = {
  id: 'cus-x', name: 'Test Person', phone: '+250788200099', joinedAt: NOW, status: 'active',
};

test('suspending records who, when and why', () => {
  const r = suspend(customer, 'Rides Admin', '  Fake requests.  ', NOW);
  assert.ok(r.ok);
  if (!r.ok) return;
  assert.equal(r.person.status, 'suspended');
  assert.deepEqual(r.person.suspension, { at: NOW, by: 'Rides Admin', reason: 'Fake requests.' });
  assert.equal(customer.status, 'active'); // the original is untouched
});

test('a suspension needs a real reason, not too long, and cannot be repeated', () => {
  for (const reason of ['', '  ', 'no'])
    assert.match((suspend(customer, 'A', reason, NOW) as { error: string }).error, /at least 5/);
  assert.match((suspend(customer, 'A', 'x'.repeat(MAX_SUSPENSION_REASON + 1), NOW) as { error: string }).error, /under 300/);
  assert.ok(suspend(customer, 'A', 'x'.repeat(MAX_SUSPENSION_REASON), NOW).ok);
  const done = suspend(customer, 'A', 'Fake requests.', NOW);
  assert.match((suspend(done.ok ? done.person : customer, 'A', 'Again please', NOW) as { error: string }).error, /already suspended/);
});

test('reactivating clears the suspension, and only works on a suspended account', () => {
  const s = suspend(customer, 'A', 'Fake requests.', NOW);
  assert.ok(s.ok);
  const back = reactivate(s.ok ? s.person : customer);
  assert.ok(back.ok && back.person.status === 'active' && back.person.suspension === undefined);
  assert.match((reactivate(customer) as { error: string }).error, /already active/);
});

test('a driver in the middle of a delivery cannot be suspended', () => {
  const busy = seed.deliveries.filter((d) => d.status !== 'completed').map((d) => d.driver.id);
  assert.ok(busy.length > 0);
  assert.match(suspensionBlock(busy[0], seed.deliveries) ?? '', /in progress/);
  assert.match(suspensionBlock('driver-1', [
    { ...seed.deliveries[0], driver: { ...seed.deliveries[0].driver, id: 'driver-1' }, status: 'booked' },
    { ...seed.deliveries[1], driver: { ...seed.deliveries[1].driver, id: 'driver-1' }, status: 'booked' },
  ]) ?? '', /2 deliveries in progress/);
  assert.equal(suspensionBlock('driver-4', seed.deliveries), undefined); // no deliveries at all
});

test('customer numbers add up from their deliveries', () => {
  const stats = customerStats('cus-1', seed.deliveries, seed.payments);
  const mine = seed.deliveries.filter((d) => d.customer.id === 'cus-1');
  assert.equal(stats.deliveries, mine.length);
  assert.equal(stats.completed, mine.filter((d) => d.status === 'completed').length);
  assert.ok(stats.spent > 0);
  assert.deepEqual(customerStats('cus-10', seed.deliveries, seed.payments), { deliveries: 0, completed: 0, spent: 0, lastDeliveryAt: undefined });
});

test('driver numbers count only completed work as earnings, tips included', () => {
  const stats = driverStats('driver-1', seed.deliveries, seed.payments);
  const done = seed.deliveries.filter((d) => d.driver.id === 'driver-1' && d.status === 'completed');
  assert.equal(stats.earnings, done.reduce((s, d) => s + d.driverFare + (d.tip ?? 0), 0));
  assert.equal(stats.completed, done.length);
  assert.ok(stats.active > 0);
  const stars = done.flatMap((d) => (d.rating ? [d.rating.stars] : []));
  assert.equal(stats.ratingCount, stars.length);
  assert.equal(driverStats('driver-4', seed.deliveries, seed.payments).averageRating, undefined);
});

test('the people filter defaults to everyone and ignores nonsense', () => {
  assert.deepEqual(parsePeopleFilter({}), { status: 'all', q: '' });
  assert.deepEqual(parsePeopleFilter({ status: 'banned', q: ' x ' }), { status: 'all', q: 'x' });
  assert.equal(parsePeopleFilter({ status: 'suspended' }).status, 'suspended');
});

test('suspended accounts come first, then the newest', () => {
  const all = filterPeople(seed.customers, { status: 'all', q: '' });
  assert.equal(all[0].status, 'suspended');
  const rest = all.filter((c) => c.status === 'active');
  for (let i = 1; i < rest.length; i++)
    assert.ok(Date.parse(rest[i - 1].joinedAt) >= Date.parse(rest[i].joinedAt));
});

test('people can be filtered by status and found by name, phone, id or extra text', () => {
  assert.ok(filterPeople(seed.customers, { status: 'suspended', q: '' }).every((c) => c.status === 'suspended'));
  assert.ok(filterPeople(seed.customers, { status: 'active', q: '' }).every((c) => c.status === 'active'));
  assert.deepEqual(filterPeople(seed.customers, { status: 'all', q: 'grace' }).map((c) => c.id), ['cus-1']);
  assert.deepEqual(filterPeople(seed.customers, { status: 'all', q: '+250788200001' }).map((c) => c.id), ['cus-1']);
  assert.deepEqual(filterPeople(seed.customers, { status: 'all', q: 'cus-3' }).map((c) => c.id), ['cus-3']);
  assert.deepEqual(filterPeople(seed.drivers, { status: 'all', q: 'rae' }, (d) => [d.plate]), []);
  assert.deepEqual(filterPeople(seed.drivers, { status: 'all', q: 'RAF 210' }, (d) => [d.plate]).map((d) => d.id), ['driver-2']);
});

const review = (kind: Review['kind'], extra: Partial<Review> = {}): Review => ({
  id: 'REV-9', kind, name: 'New Place', applicant: 'Owner Name', phone: '+250788300099',
  address: 'Kigali', submittedAt: NOW, status: 'approved', ...extra,
});

test('an approved driver registration becomes a driver account', () => {
  const d = driverFromReview(review('driver', { vehicle: 'Moto' }), ['driver-1', 'driver-6'], NOW);
  assert.equal(d.id, 'driver-7');
  assert.equal(d.vehicleKind, 'moto');
  assert.equal(d.status, 'active');
  assert.equal(d.online, false);
  assert.equal(driverFromReview(review('driver', { vehicle: 'Cab' }), [], NOW).vehicleKind, 'cab');
  assert.equal(driverFromReview(review('driver', { vehicle: 'Pickup truck' }), [], NOW).vehicleKind, 'hilux');
});

test('an approved shop or restaurant becomes a merchant with an empty catalogue', () => {
  const m = merchantFromReview(review('restaurant', { category: 'Cafe' }), ['mer-1', 'mer-6'], NOW);
  assert.equal(m.id, 'mer-7');
  assert.equal(m.kind, 'restaurant');
  assert.equal(m.owner, 'Owner Name');
  assert.equal(m.products, 0);
  assert.equal(m.fromReview, 'REV-9');
  assert.equal(merchantFromReview(review('shop'), [], NOW).category, 'General');
});
