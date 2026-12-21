import assert from 'node:assert/strict';
import { test } from 'node:test';

import { buildSeed } from '../src/lib/data/seed';
import { breakdownOf } from '../src/lib/deliveries';
import {
  MAX_REFUND_REASON,
  filterPayments,
  parsePaymentFilter,
  paymentsCsv,
  periodStart,
  refund,
  refundBlock,
  summarizePayments,
} from '../src/lib/payments';
import type { Payment, Payout } from '../src/lib/types';

const NOW_MS = Date.parse('2026-11-20T10:00:00Z');
const NOW = new Date(NOW_MS).toISOString();
const seed = buildSeed(NOW_MS);
const find = (pred: (p: Payment) => boolean) => seed.payments.find(pred)!;

test('every delivery has its payment, and the amount is exactly what the customer was charged', () => {
  for (const d of seed.deliveries) {
    const pay = seed.payments.find((p) => p.kind === 'delivery' && p.requestId === d.id);
    assert.ok(pay, d.id);
    assert.equal(pay.amount, breakdownOf(d).total, d.id);
    assert.equal(pay.status, 'succeeded', d.id);
    assert.equal(pay.customerId, d.customer.id, d.id);
    assert.equal(pay.method, d.paymentMethod, d.id);
  }
});

test('a tip has its own payment, for exactly the tip', () => {
  for (const d of seed.deliveries.filter((x) => x.tip)) {
    const tip = seed.payments.find((p) => p.kind === 'tip' && p.requestId === d.id);
    assert.ok(tip, d.id);
    assert.equal(tip.amount, d.tip, d.id);
  }
  assert.equal(seed.payments.filter((p) => p.kind === 'tip').length, seed.deliveries.filter((d) => d.tip).length);
});

test('the seed has one payment in every state, with the details each state needs', () => {
  for (const status of ['succeeded', 'pending', 'failed', 'refunded'] as const)
    assert.ok(seed.payments.some((p) => p.status === status), status);
  for (const p of seed.payments) {
    if (p.status === 'failed') assert.ok(p.failureReason, p.id);
    if (p.status === 'refunded') assert.ok(p.refund && p.refund.reason, p.id);
    if (p.status === 'succeeded' || p.status === 'refunded') assert.ok(p.completedAt && p.reference, p.id);
    assert.equal(Boolean(p.refund), p.status === 'refunded', p.id);
  }
  assert.equal(new Set(seed.payments.map((p) => p.id)).size, seed.payments.length);
});

test('payment ids increase with time', () => {
  const sorted = [...seed.payments].sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt));
  assert.deepEqual(sorted.map((p) => p.id), seed.payments.map((p) => p.id));
});

test('the filter defaults to the last 30 days and ignores nonsense', () => {
  assert.deepEqual(parsePaymentFilter({}), { period: '30d', status: 'all', kind: 'all', q: '' });
  assert.deepEqual(parsePaymentFilter({ period: 'forever', status: 'x', kind: 'y', q: ' a ' }), { period: '30d', status: 'all', kind: 'all', q: 'a' });
  assert.deepEqual(parsePaymentFilter({ period: 'all', status: 'failed', kind: 'tip' }), { period: 'all', status: 'failed', kind: 'tip', q: '' });
});

test('periods start where they should, with today following Kigali', () => {
  assert.equal(periodStart('all', NOW_MS), 0);
  assert.equal(periodStart('7d', NOW_MS), NOW_MS - 7 * 86_400_000);
  assert.equal(periodStart('30d', NOW_MS), NOW_MS - 30 * 86_400_000);
  assert.equal(periodStart('today', NOW_MS), Date.parse('2026-11-19T22:00:00Z'));
});

test('payments are filtered by period, status and type, newest first', () => {
  const all = filterPayments(seed.payments, { period: 'all', status: 'all', kind: 'all', q: '' }, NOW_MS);
  assert.equal(all.length, seed.payments.length);
  for (let i = 1; i < all.length; i++) assert.ok(Date.parse(all[i - 1].createdAt) >= Date.parse(all[i].createdAt));
  const failed = filterPayments(seed.payments, { period: 'all', status: 'failed', kind: 'all', q: '' }, NOW_MS);
  assert.ok(failed.length > 0 && failed.every((p) => p.status === 'failed'));
  const tips = filterPayments(seed.payments, { period: 'all', status: 'all', kind: 'tip', q: '' }, NOW_MS);
  assert.ok(tips.length > 0 && tips.every((p) => p.kind === 'tip'));
  const week = filterPayments(seed.payments, { period: '7d', status: 'all', kind: 'all', q: '' }, NOW_MS);
  assert.ok(week.length < all.length && week.every((p) => Date.parse(p.createdAt) >= NOW_MS - 7 * 86_400_000));
});

test('payments can be found by id, customer, phone, reference or delivery', () => {
  const by = (q: string) => filterPayments(seed.payments, { period: 'all', status: 'all', kind: 'all', q }, NOW_MS);
  const sample = find((p) => p.kind === 'delivery' && p.status === 'succeeded');
  assert.ok(by(sample.id).some((p) => p.id === sample.id));
  assert.ok(by(sample.reference!.toLowerCase()).some((p) => p.id === sample.id));
  assert.ok(by(sample.requestId).some((p) => p.id === sample.id));
  assert.ok(by(sample.customerName.split(' ')[0]).length > 0);
  assert.ok(by(sample.phone).length > 0);
  assert.deepEqual(by('nothing-like-this'), []);
});

test('the money split always adds up to what was collected', () => {
  const summary = summarizePayments(seed.payments, seed.deliveries);
  const parts = Object.values(summary.split).reduce((a, b) => a + b, 0);
  assert.equal(parts, summary.collected);
  assert.equal(
    summary.collected,
    seed.payments.filter((p) => p.status === 'succeeded').reduce((s, p) => s + p.amount, 0),
  );
  assert.equal(summary.split.other, 0);
  assert.ok(summary.split.serviceFees > 0 && summary.split.tax > 0 && summary.split.tips > 0 && summary.split.packaging > 0);
});

test('failed, pending and refunded payments are never collected', () => {
  const summary = summarizePayments(seed.payments, seed.deliveries);
  assert.equal(summary.failed, seed.payments.filter((p) => p.status === 'failed').length);
  assert.equal(summary.pending, 1);
  assert.equal(summary.refunded, find((p) => p.status === 'refunded').amount);
  const onlyFailed = summarizePayments(seed.payments.filter((p) => p.status !== 'succeeded'), seed.deliveries);
  assert.equal(onlyFailed.collected, 0);
});

test('a payment that cannot be matched to a delivery is counted as other, so nothing is lost', () => {
  const stray: Payment = { ...find((p) => p.status === 'succeeded' && p.kind === 'delivery'), requestId: 'DLV-9999' };
  const s = summarizePayments([stray], seed.deliveries);
  assert.equal(s.split.other, stray.amount);
  assert.equal(Object.values(s.split).reduce((a, b) => a + b, 0), s.collected);
});

const paid = () => find((p) => p.kind === 'delivery' && p.status === 'succeeded' && p.requestId === 'DLV-1011');

test('a paid payment can be refunded in full, with who, when and why', () => {
  const r = refund(paid(), 'Rides Admin', '  Parcel arrived damaged.  ', NOW, []);
  assert.ok(r.ok);
  if (!r.ok) return;
  assert.equal(r.payment.status, 'refunded');
  assert.deepEqual(r.payment.refund, { at: NOW, by: 'Rides Admin', reason: 'Parcel arrived damaged.' });
  assert.equal(r.payment.amount, paid().amount);
  assert.equal(paid().status, 'succeeded'); // the original is untouched
});

test('only a payment that went through can be refunded, and only once', () => {
  const err = (p: Payment) => (refund(p, 'A', 'A fair reason.', NOW, []) as { error: string }).error;
  assert.match(err(find((p) => p.status === 'failed')), /never went through/);
  assert.match(err(find((p) => p.status === 'pending')), /still waiting/);
  assert.match(err(find((p) => p.status === 'refunded')), /already refunded/);
});

test('a refund needs a real reason that is not too long', () => {
  for (const reason of ['', '   ', 'no'])
    assert.match((refund(paid(), 'A', reason, NOW, []) as { error: string }).error, /at least 5/);
  assert.match((refund(paid(), 'A', 'x'.repeat(MAX_REFUND_REASON + 1), NOW, []) as { error: string }).error, /under 300/);
  assert.ok(refund(paid(), 'A', 'x'.repeat(MAX_REFUND_REASON), NOW, []).ok);
});

const payoutFor = (status: Payout['status'], kind: 'delivery' | 'tip' = 'delivery'): Payout => ({
  id: 'PO-9', driverId: 'driver-2', driverName: 'Aline U.', amount: 4500,
  items: [{ deliveryId: 'DLV-1011', kind, amount: 4500 }], status, createdAt: NOW, createdBy: 'A',
});

test('a payment cannot be refunded once the driver is in a payout that stands', () => {
  assert.match(refundBlock(paid(), [payoutFor('paid')]) ?? '', /already been paid/);
  assert.match(refundBlock(paid(), [payoutFor('pending')]) ?? '', /Cancel that payout first/);
  assert.equal(refundBlock(paid(), [payoutFor('cancelled')]), undefined);
  assert.equal(refundBlock(paid(), []), undefined);
  assert.equal(refundBlock(paid(), [payoutFor('paid', 'tip')]), undefined); // a tip payout is a different thing
  assert.match((refund(paid(), 'A', 'A fair reason.', NOW, [payoutFor('paid')]) as { error: string }).error, /already been paid/);
});

test('the CSV has a header, one line per payment, and uses Windows line endings', () => {
  const csv = paymentsCsv(seed.payments);
  const lines = csv.split('\r\n');
  assert.equal(lines.length, seed.payments.length + 2); // header + rows + trailing empty
  assert.equal(lines[lines.length - 1], '');
  assert.match(lines[0], /^Payment,Created,Completed,Type,Request,Customer,Phone,Method,Amount \(RWF\),Status,Reference/);
  assert.ok(lines[1].startsWith('PAY-'));
});

test('commas, quotes and line breaks in the data cannot break the columns', () => {
  const p: Payment = { ...paid(), customerName: 'Doe, "Jane"\nSmith', failureReason: 'a,b' };
  const row = paymentsCsv([p]).split('\r\n')[1];
  assert.ok(row.includes('"Doe, ""Jane""\nSmith"'));
});

test('text that a spreadsheet would run as a formula is neutralised', () => {
  for (const evil of ['=HYPERLINK("http://x")', '+1+1', '-2+3', '@SUM(A1)']) {
    const row = paymentsCsv([{ ...paid(), customerName: evil }]).split('\r\n')[1];
    assert.ok(row.includes(`'${evil.replace(/"/g, '""')}`) || row.includes(`"'${evil.replace(/"/g, '""')}`), evil);
    assert.ok(!new RegExp(`(^|,)${evil.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`).test(row), evil);
  }
});
