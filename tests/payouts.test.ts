import assert from 'node:assert/strict';
import { test } from 'node:test';

import { buildSeed } from '../src/lib/data/seed';
import {
  MAX_REFERENCE,
  cancelPayout,
  createPayout,
  earningLines,
  markPaid,
  owedByDriver,
  owedLines,
  summarizePayouts,
} from '../src/lib/payouts';
import type { Payment, Payout } from '../src/lib/types';

const NOW_MS = Date.parse('2026-11-20T10:00:00Z');
const NOW = new Date(NOW_MS).toISOString();
const seed = buildSeed(NOW_MS);
const sum = (lines: { amount: number }[]) => lines.reduce((s, l) => s + l.amount, 0);

test('a driver earns the fare on completed deliveries, and tips when the tip was paid', () => {
  const lines = earningLines('driver-1', seed.deliveries, seed.payments);
  const done = seed.deliveries.filter((d) => d.driver.id === 'driver-1' && d.status === 'completed');
  assert.equal(lines.filter((l) => l.kind === 'delivery').length, done.length);
  assert.equal(sum(lines), done.reduce((s, d) => s + d.driverFare + (d.tip ?? 0), 0));
  assert.equal(lines.filter((l) => l.kind === 'tip').length, done.filter((d) => d.tip).length);
});

test('nothing is earned on a delivery that is not completed', () => {
  const busy = seed.deliveries.find((d) => d.status !== 'completed')!;
  assert.deepEqual(earningLines(busy.driver.id, seed.deliveries.filter((d) => d.id === busy.id), seed.payments), []);
});

test('a refunded payment takes that earning away', () => {
  const target = seed.deliveries.find((d) => d.driver.id === 'driver-1' && d.status === 'completed' && d.tip)!;
  const refunded: Payment[] = seed.payments.map((p) =>
    p.requestId === target.id && p.kind === 'delivery' ? { ...p, status: 'refunded' as const } : p,
  );
  const before = earningLines('driver-1', seed.deliveries, seed.payments);
  const after = earningLines('driver-1', seed.deliveries, refunded);
  assert.equal(sum(before) - sum(after), target.driverFare);
  assert.ok(after.some((l) => l.deliveryId === target.id && l.kind === 'tip')); // the tip stands
  const tipRefunded: Payment[] = seed.payments.map((p) =>
    p.requestId === target.id && p.kind === 'tip' ? { ...p, status: 'refunded' as const } : p,
  );
  assert.equal(sum(before) - sum(earningLines('driver-1', seed.deliveries, tipRefunded)), target.tip);
});

test('earnings already in a payout are no longer owed, but a cancelled payout gives them back', () => {
  const all = owedLines('driver-3', seed.deliveries, seed.payments, []);
  const owed = owedLines('driver-3', seed.deliveries, seed.payments, seed.payouts);
  assert.ok(sum(all) > sum(owed)); // driver-3 has a pending payout in the seed
  const cancelled: Payout[] = seed.payouts.map((p) => (p.driverId === 'driver-3' ? { ...p, status: 'cancelled' as const } : p));
  assert.equal(sum(owedLines('driver-3', seed.deliveries, seed.payments, cancelled)), sum(all));
});

test('the owed list shows only drivers who are owed something, biggest first', () => {
  const rows = owedByDriver(seed.drivers, seed.deliveries, seed.payments, seed.payouts);
  assert.ok(rows.length > 0 && rows.every((r) => r.amount > 0));
  for (let i = 1; i < rows.length; i++) assert.ok(rows[i - 1].amount >= rows[i].amount);
  assert.ok(!rows.some((r) => r.driverId === 'driver-4')); // no deliveries at all
  for (const r of rows) assert.equal(r.amount, sum(r.lines));
});

test('a payout holds everything owed, starts pending, and numbers carry on', () => {
  const driver = seed.drivers.find((d) => d.id === 'driver-1')!;
  const lines = owedLines('driver-1', seed.deliveries, seed.payments, seed.payouts);
  const r = createPayout(driver, lines, 'Rides Admin', NOW, seed.payouts);
  assert.ok(r.ok);
  if (!r.ok) return;
  assert.equal(r.payout.id, `PO-${seed.payouts.length + 1}`);
  assert.equal(r.payout.status, 'pending');
  assert.equal(r.payout.amount, sum(lines));
  assert.equal(r.payout.items.length, lines.length);
  assert.equal(r.payout.driverName, 'Eric N.');
  // Once it exists, those earnings are no longer owed.
  assert.equal(sum(owedLines('driver-1', seed.deliveries, seed.payments, [...seed.payouts, r.payout])), 0);
});

test('a payout needs something to pay', () => {
  const driver = seed.drivers[0];
  assert.match((createPayout(driver, [], 'A', NOW, []) as { error: string }).error, /nothing to pay/);
});

test('a payout is paid once, with the transfer reference, and cannot then be cancelled', () => {
  const pending = seed.payouts.find((p) => p.status === 'pending')!;
  for (const ref of ['', '  ', 'abc'])
    assert.match((markPaid(pending, ref, 'A', NOW) as { error: string }).error, /at least 4/);
  assert.match((markPaid(pending, 'x'.repeat(MAX_REFERENCE + 1), 'A', NOW) as { error: string }).error, /under 60/);
  const r = markPaid(pending, '  MP261120.1043.B1  ', 'Rides Admin', NOW);
  assert.ok(r.ok);
  if (!r.ok) return;
  assert.equal(r.payout.status, 'paid');
  assert.equal(r.payout.reference, 'MP261120.1043.B1');
  assert.equal(r.payout.paidBy, 'Rides Admin');
  assert.equal(pending.status, 'pending'); // original untouched
  assert.match((markPaid(r.payout, 'MP-AGAIN-1', 'A', NOW) as { error: string }).error, /already paid/);
  assert.match((cancelPayout(r.payout, 'Changed my mind.', 'A', NOW) as { error: string }).error, /paid payout cannot be cancelled/);
});

test('a pending payout can be cancelled with a reason, once', () => {
  const pending = seed.payouts.find((p) => p.status === 'pending')!;
  for (const reason of ['', 'no'])
    assert.match((cancelPayout(pending, reason, 'A', NOW) as { error: string }).error, /at least 5/);
  const r = cancelPayout(pending, '  Wrong phone number.  ', 'Rides Admin', NOW);
  assert.ok(r.ok);
  if (!r.ok) return;
  assert.equal(r.payout.status, 'cancelled');
  assert.equal(r.payout.cancelReason, 'Wrong phone number.');
  assert.match((cancelPayout(r.payout, 'Again please.', 'A', NOW) as { error: string }).error, /already cancelled/);
  assert.match((markPaid(r.payout, 'MP-NOPE-123', 'A', NOW) as { error: string }).error, /cancelled/);
});

test('the payout totals add up', () => {
  const owed = owedByDriver(seed.drivers, seed.deliveries, seed.payments, seed.payouts);
  const s = summarizePayouts(owed, seed.payouts);
  assert.equal(s.owed, owed.reduce((a, r) => a + r.amount, 0));
  assert.equal(s.pending, seed.payouts.filter((p) => p.status === 'pending').reduce((a, p) => a + p.amount, 0));
  assert.equal(s.paid, seed.payouts.filter((p) => p.status === 'paid').reduce((a, p) => a + p.amount, 0));
  assert.equal(summarizePayouts(owed, seed.payouts, NOW_MS + 1).paid, 0); // nothing paid after "now"
});

test('everything earned is in exactly one place: owed, in a pending payout, or paid', () => {
  for (const driver of seed.drivers) {
    const earned = sum(earningLines(driver.id, seed.deliveries, seed.payments));
    const owed = sum(owedLines(driver.id, seed.deliveries, seed.payments, seed.payouts));
    const standing = seed.payouts.filter((p) => p.driverId === driver.id && p.status !== 'cancelled').reduce((s, p) => s + p.amount, 0);
    assert.equal(earned, owed + standing, driver.id);
  }
});

test('the seeded payouts follow the rules', () => {
  assert.ok(seed.payouts.some((p) => p.status === 'paid') && seed.payouts.some((p) => p.status === 'pending'));
  for (const p of seed.payouts) {
    assert.equal(p.amount, p.items.reduce((s, i) => s + i.amount, 0), p.id);
    assert.equal(Boolean(p.reference && p.paidAt && p.paidBy), p.status === 'paid', p.id);
  }
  assert.equal(new Set(seed.payouts.map((p) => p.id)).size, seed.payouts.length);
});
