import assert from 'node:assert/strict';
import { test } from 'node:test';

import { buildSeed } from '../src/lib/data/seed';
import {
  filterDeliveries,
  filterReviews,
  listHref,
  parseDeliveryFilter,
  parseReviewFilter,
} from '../src/lib/filters';

const seed = buildSeed(Date.parse('2026-11-20T12:00:00Z'));

test('the review queue opens on what is waiting', () => {
  assert.deepEqual(parseReviewFilter({}), { status: 'pending', kind: undefined, q: '' });
});

test('review filters read the address and ignore anything unexpected', () => {
  assert.deepEqual(parseReviewFilter({ status: 'all', kind: 'driver', q: ' Moto ' }), {
    status: 'all',
    kind: 'driver',
    q: 'Moto',
  });
  assert.deepEqual(parseReviewFilter({ status: 'deleted', kind: 'x' }), {
    status: 'pending',
    kind: undefined,
    q: '',
  });
  assert.equal(parseReviewFilter({ status: ['rejected', 'approved'] }).status, 'rejected');
  assert.equal(parseReviewFilter({ q: 'a'.repeat(500) }).q.length, 80);
});

test('waiting registrations show the oldest first, decided ones the newest first', () => {
  const waiting = filterReviews(seed.reviews, parseReviewFilter({}));
  assert.ok(waiting.length > 1);
  assert.ok(waiting.every((r) => r.status === 'pending'));
  for (let i = 1; i < waiting.length; i++)
    assert.ok(Date.parse(waiting[i - 1].submittedAt) <= Date.parse(waiting[i].submittedAt));

  const all = filterReviews(seed.reviews, parseReviewFilter({ status: 'all' }));
  assert.equal(all.length, seed.reviews.length);
  for (let i = 1; i < all.length; i++)
    assert.ok(Date.parse(all[i - 1].submittedAt) >= Date.parse(all[i].submittedAt));
});

test('registrations can be narrowed by type and by search', () => {
  const drivers = filterReviews(seed.reviews, parseReviewFilter({ status: 'all', kind: 'driver' }));
  assert.ok(drivers.length > 0 && drivers.every((r) => r.kind === 'driver'));
  const found = filterReviews(seed.reviews, parseReviewFilter({ status: 'all', q: 'inka' }));
  assert.deepEqual(found.map((r) => r.name), ['Inka Grill']);
  assert.deepEqual(
    filterReviews(seed.reviews, parseReviewFilter({ status: 'all', q: 'zzzz-nothing' })),
    [],
  );
});

test('registrations can also be found by category or vehicle', () => {
  const by = (q: string) =>
    filterReviews(seed.reviews, parseReviewFilter({ status: 'all', q })).map((r) => r.name);
  assert.ok(by('groceries').includes('Kigali Fresh Market'));
  assert.ok(by('groceries').includes('QuickMart'));
  assert.ok(by('moto').includes('Patrick Habimana'));
  assert.ok(!by('moto').includes('Inka Grill'));
});

test('deliveries open on the ones still in progress', () => {
  assert.deepEqual(parseDeliveryFilter({}), { status: 'active', q: '' });
  assert.deepEqual(parseDeliveryFilter({ status: 'bogus' }), { status: 'active', q: '' });
  assert.equal(parseDeliveryFilter({ status: 'in-transit' }).status, 'in-transit');
  assert.equal(parseDeliveryFilter({ status: 'all' }).status, 'all');
});

test('delivery filters split active from completed and by exact status', () => {
  const active = filterDeliveries(seed.deliveries, { status: 'active', q: '' });
  assert.ok(active.length > 0 && active.every((d) => d.status !== 'completed'));
  const done = filterDeliveries(seed.deliveries, { status: 'completed', q: '' });
  assert.ok(done.length > 0 && done.every((d) => d.status === 'completed'));
  assert.equal(active.length + done.length, seed.deliveries.length);
  const transit = filterDeliveries(seed.deliveries, { status: 'in-transit', q: '' });
  assert.ok(transit.every((d) => d.status === 'in-transit'));
});

test('deliveries can be found by id, customer, driver or place', () => {
  const by = (q: string) => filterDeliveries(seed.deliveries, { status: 'all', q }).map((d) => d.id);
  assert.deepEqual(by('DLV-1005'), ['DLV-1005']);
  assert.ok(by('grace').length > 0);
  assert.ok(by('eric').length > 0);
  assert.ok(by('kanombe').length > 0);
  assert.deepEqual(by('nothing-matches-this'), []);
});

test('the most recently moved delivery comes first', () => {
  const list = filterDeliveries(seed.deliveries, { status: 'all', q: '' });
  const last = (d: (typeof list)[number]) => Date.parse(d.history[d.history.length - 1].at);
  for (let i = 1; i < list.length; i++) assert.ok(last(list[i - 1]) >= last(list[i]));
});

test('links keep the other filters and drop empty ones', () => {
  assert.equal(listHref('/reviews', { status: 'all', q: 'inka' }, { kind: 'shop' }), '/reviews?status=all&q=inka&kind=shop');
  assert.equal(listHref('/reviews', { status: 'all', kind: 'shop' }, { kind: undefined }), '/reviews?status=all');
  assert.equal(listHref('/reviews', {}, {}), '/reviews');
});
