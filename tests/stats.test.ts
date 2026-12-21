import assert from 'node:assert/strict';
import { test } from 'node:test';

import { buildSeed } from '../src/lib/data/seed';
import { dashboardStats } from '../src/lib/stats';

// Noon in Kigali on 20 November 2026.
const NOW = Date.parse('2026-11-20T10:00:00Z');
const seed = buildSeed(NOW);
const stats = dashboardStats(seed.reviews, seed.deliveries, seed.payments, NOW);

test('pending registrations are counted by type', () => {
  const pending = seed.reviews.filter((r) => r.status === 'pending');
  assert.equal(stats.pendingReviews.total, pending.length);
  assert.equal(
    stats.pendingReviews.shop + stats.pendingReviews.restaurant + stats.pendingReviews.driver,
    pending.length,
  );
  assert.ok(stats.pendingReviews.shop > 0 && stats.pendingReviews.driver > 0);
});

test('active deliveries are counted by status and exclude completed ones', () => {
  const sum = Object.values(stats.activeDeliveries.byStatus).reduce((a, b) => a + b, 0);
  assert.equal(sum, stats.activeDeliveries.total);
  assert.equal(stats.activeDeliveries.byStatus.completed, 0);
  assert.equal(
    stats.activeDeliveries.total,
    seed.deliveries.filter((d) => d.status !== 'completed').length,
  );
});

test('today is counted on the Kigali clock', () => {
  // Midnight Kigali is 22:00 UTC. Move "now" to just after it, and everything
  // seeded "hours ago" falls on the previous day.
  const earlyMorning = Date.parse('2026-11-20T22:05:00Z');
  const early = dashboardStats(seed.reviews, seed.deliveries, seed.payments, earlyMorning);
  assert.equal(early.completedToday, 0);
  assert.equal(early.paidToday, 0);
});

test('money paid today is what customers actually paid, tips included, refunds not', () => {
  const startOfToday = Date.parse('2026-11-19T22:00:00Z');
  const expected = seed.payments
    .filter((p) => p.status === 'succeeded' && Date.parse(p.completedAt ?? p.createdAt) >= startOfToday)
    .reduce((sum, p) => sum + p.amount, 0);
  assert.equal(stats.paidToday, expected);
  assert.ok(stats.paidToday > 0);
});

test('only payments that failed in the last week need attention', () => {
  const failed = seed.payments.filter((p) => p.status === 'failed');
  const old = failed.filter((p) => Date.parse(p.createdAt) < NOW - 7 * 86_400_000);
  assert.ok(old.length > 0, 'the seed includes an old failure');
  assert.equal(stats.failedPayments, failed.length - old.length);
});
