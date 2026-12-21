import type { Delivery, Payment, PaymentKind, Payout, PayoutItem } from './types';

// One thing a driver has earned: the fare for a delivery, or a tip on it. Each
// is counted only while the customer's payment for it stands. A refund removes
// it.
export type EarningLine = {
  deliveryId: string;
  kind: PaymentKind;
  amount: number;
  at: string; // when the delivery was completed
};

const lineKey = (deliveryId: string, kind: PaymentKind) => `${deliveryId}:${kind}`;

const succeeded = (payments: Payment[], deliveryId: string, kind: PaymentKind) =>
  payments.find((p) => p.requestId === deliveryId && p.kind === kind && p.status === 'succeeded');

// Everything a driver has earned from completed deliveries, whether or not it
// has been paid out yet.
export function earningLines(
  driverId: string,
  deliveries: Delivery[],
  payments: Payment[],
): EarningLine[] {
  const lines: EarningLine[] = [];
  for (const d of deliveries) {
    if (d.driver.id !== driverId || d.status !== 'completed') continue;
    const at = d.history[d.history.length - 1].at;
    if (succeeded(payments, d.id, 'delivery'))
      lines.push({ deliveryId: d.id, kind: 'delivery', amount: d.driverFare, at });
    const tip = succeeded(payments, d.id, 'tip');
    if (tip) lines.push({ deliveryId: d.id, kind: 'tip', amount: tip.amount, at });
  }
  return lines;
}

// What is already in a payout that has not been cancelled.
const taken = (payouts: Payout[]) =>
  new Set(
    payouts
      .filter((p) => p.status !== 'cancelled')
      .flatMap((p) => p.items.map((i) => lineKey(i.deliveryId, i.kind))),
  );

// What is still waiting to be put into a payout.
export function owedLines(
  driverId: string,
  deliveries: Delivery[],
  payments: Payment[],
  payouts: Payout[],
): EarningLine[] {
  const used = taken(payouts);
  return earningLines(driverId, deliveries, payments).filter(
    (line) => !used.has(lineKey(line.deliveryId, line.kind)),
  );
}

export type OwedRow = { driverId: string; driverName: string; lines: EarningLine[]; amount: number };

// Drivers who are owed something, the largest amount first.
export function owedByDriver(
  drivers: { id: string; name: string }[],
  deliveries: Delivery[],
  payments: Payment[],
  payouts: Payout[],
): OwedRow[] {
  return drivers
    .map((driver) => {
      const lines = owedLines(driver.id, deliveries, payments, payouts);
      return {
        driverId: driver.id,
        driverName: driver.name,
        lines,
        amount: lines.reduce((sum, l) => sum + l.amount, 0),
      };
    })
    .filter((row) => row.amount > 0)
    .sort((a, b) => b.amount - a.amount);
}

export type PayoutResult = { ok: true; payout: Payout } | { ok: false; error: string };

// Puts everything a driver is owed into one payout. It starts pending, and
// those earnings cannot go into a second payout while it stands.
export function createPayout(
  driver: { id: string; name: string },
  lines: EarningLine[],
  adminName: string,
  nowIso: string,
  existing: Payout[],
): PayoutResult {
  const amount = lines.reduce((sum, l) => sum + l.amount, 0);
  if (lines.length === 0 || amount <= 0)
    return { ok: false, error: 'There is nothing to pay this driver right now.' };
  const next = existing.reduce((highest, p) => Math.max(highest, Number(p.id.slice(3)) || 0), 0) + 1;
  const items: PayoutItem[] = lines.map((l) => ({ deliveryId: l.deliveryId, kind: l.kind, amount: l.amount }));
  return {
    ok: true,
    payout: {
      id: `PO-${next}`,
      driverId: driver.id,
      driverName: driver.name,
      amount,
      items,
      status: 'pending',
      createdAt: nowIso,
      createdBy: adminName,
    },
  };
}

export const MIN_REFERENCE = 4;
export const MAX_REFERENCE = 60;

// Once the transfer has been made, record it with the provider's reference.
export function markPaid(
  payout: Payout,
  reference: string,
  adminName: string,
  nowIso: string,
): PayoutResult {
  if (payout.status !== 'pending')
    return { ok: false, error: payout.status === 'paid' ? 'This payout is already paid.' : 'This payout was cancelled.' };
  const ref = reference.trim();
  if (ref.length < MIN_REFERENCE)
    return { ok: false, error: `Enter the transfer reference, at least ${MIN_REFERENCE} characters.` };
  if (ref.length > MAX_REFERENCE)
    return { ok: false, error: `Keep the reference under ${MAX_REFERENCE} characters.` };
  return { ok: true, payout: { ...payout, status: 'paid', paidAt: nowIso, paidBy: adminName, reference: ref } };
}

export const MIN_CANCEL_REASON = 5;
export const MAX_CANCEL_REASON = 300;

// A payout that has not been paid yet can be cancelled, which puts its earnings
// back in what the driver is owed.
export function cancelPayout(
  payout: Payout,
  reason: string,
  adminName: string,
  nowIso: string,
): PayoutResult {
  if (payout.status !== 'pending')
    return { ok: false, error: payout.status === 'paid' ? 'A paid payout cannot be cancelled.' : 'This payout was already cancelled.' };
  const text = reason.trim();
  if (text.length < MIN_CANCEL_REASON)
    return { ok: false, error: `Give a reason of at least ${MIN_CANCEL_REASON} characters.` };
  if (text.length > MAX_CANCEL_REASON)
    return { ok: false, error: `Keep the reason under ${MAX_CANCEL_REASON} characters.` };
  return {
    ok: true,
    payout: { ...payout, status: 'cancelled', cancelledAt: nowIso, cancelledBy: adminName, cancelReason: text },
  };
}

export type PayoutSummary = {
  owed: number; // earned, not yet in a payout
  pending: number; // in a payout that has not been paid
  paid: number; // paid out since the given time
};

export function summarizePayouts(owed: OwedRow[], payouts: Payout[], sinceMs = 0): PayoutSummary {
  return {
    owed: owed.reduce((sum, row) => sum + row.amount, 0),
    pending: payouts.filter((p) => p.status === 'pending').reduce((sum, p) => sum + p.amount, 0),
    paid: payouts
      .filter((p) => p.status === 'paid' && Date.parse(p.paidAt ?? p.createdAt) >= sinceMs)
      .reduce((sum, p) => sum + p.amount, 0),
  };
}
