import { breakdownOf } from './deliveries';
import type {
  Delivery,
  Payment,
  PaymentKind,
  PaymentMethod,
  PaymentStatus,
  Payout,
} from './types';

export const paymentStatusLabels: Record<PaymentStatus, string> = {
  pending: 'Waiting for the customer',
  succeeded: 'Paid',
  failed: 'Failed',
  refunded: 'Refunded',
};

export const paymentKindLabels: Record<PaymentKind, string> = {
  delivery: 'Delivery',
  tip: 'Tip',
};

export const methodLabels: Record<PaymentMethod, string> = {
  mtn_momo: 'MTN Mobile Money',
  airtel_money: 'Airtel Money',
};

export type Period = 'today' | '7d' | '30d' | 'all';

export const periodLabels: Record<Period, string> = {
  today: 'Today',
  '7d': 'Last 7 days',
  '30d': 'Last 30 days',
  all: 'All time',
};

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const KIGALI_OFFSET = 2 * HOUR;

// When a period starts, as a timestamp. "Today" follows Kigali's clock.
export function periodStart(period: Period, nowMs: number): number {
  if (period === 'all') return 0;
  if (period === 'today') return Math.floor((nowMs + KIGALI_OFFSET) / DAY) * DAY - KIGALI_OFFSET;
  return nowMs - (period === '7d' ? 7 : 30) * DAY;
}

export type PaymentFilter = {
  period: Period;
  status: PaymentStatus | 'all';
  kind: PaymentKind | 'all';
  q: string;
};

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
const periods: readonly string[] = ['today', '7d', '30d', 'all'];
const statuses: readonly string[] = ['pending', 'succeeded', 'failed', 'refunded'];

// Reads the address bar. Anything unexpected falls back to the default view.
export function parsePaymentFilter(
  params: Record<string, string | string[] | undefined>,
): PaymentFilter {
  const period = first(params.period);
  const status = first(params.status);
  const kind = first(params.kind);
  return {
    period: periods.includes(period ?? '') ? (period as Period) : '30d',
    status: statuses.includes(status ?? '') ? (status as PaymentStatus) : 'all',
    kind: kind === 'delivery' || kind === 'tip' ? kind : 'all',
    q: (first(params.q) ?? '').trim().slice(0, 80),
  };
}

// Newest first.
export function filterPayments(
  payments: Payment[],
  filter: PaymentFilter,
  nowMs: number,
): Payment[] {
  const since = periodStart(filter.period, nowMs);
  const needle = filter.q.toLowerCase();
  return payments
    .filter(
      (p) =>
        Date.parse(p.createdAt) >= since &&
        (filter.status === 'all' || p.status === filter.status) &&
        (filter.kind === 'all' || p.kind === filter.kind) &&
        (!needle ||
          [p.id, p.requestId, p.customerId, p.customerName, p.phone, p.reference ?? '']
            .some((text) => text.toLowerCase().includes(needle))),
    )
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt) || b.id.localeCompare(a.id, undefined, { numeric: true }));
}

export type PaymentSummary = {
  collected: number; // everything successfully paid, refunds not included
  refunded: number;
  failed: number; // how many
  pending: number; // how many
  // Where the collected money goes. The parts always add up to `collected`.
  split: {
    driverFares: number;
    tips: number;
    serviceFees: number;
    tax: number;
    packaging: number;
    other: number; // anything that cannot be matched to a delivery
  };
};

export function summarizePayments(payments: Payment[], deliveries: Delivery[]): PaymentSummary {
  const split = { driverFares: 0, tips: 0, serviceFees: 0, tax: 0, packaging: 0, other: 0 };
  let collected = 0;
  let refunded = 0;
  for (const p of payments) {
    if (p.status === 'refunded') refunded += p.amount;
    if (p.status !== 'succeeded') continue;
    collected += p.amount;
    if (p.kind === 'tip') {
      split.tips += p.amount;
      continue;
    }
    const delivery = deliveries.find((d) => d.id === p.requestId);
    const b = delivery && breakdownOf(delivery);
    if (b && b.total === p.amount) {
      split.driverFares += b.driverFare;
      split.serviceFees += b.serviceFee;
      split.tax += b.tax + b.packagingTax;
      split.packaging += b.packagingFee;
    } else {
      split.other += p.amount;
    }
  }
  return {
    collected,
    refunded,
    failed: payments.filter((p) => p.status === 'failed').length,
    pending: payments.filter((p) => p.status === 'pending').length,
    split,
  };
}

export const MIN_REFUND_REASON = 5;
export const MAX_REFUND_REASON = 300;

// A refund cannot be made once the driver's share of that payment is in a
// payout that has not been cancelled: the money has already been counted out.
export function refundBlock(payment: Payment, payouts: Payout[]): string | undefined {
  const inPayout = payouts.find(
    (payout) =>
      payout.status !== 'cancelled' &&
      payout.items.some((i) => i.deliveryId === payment.requestId && i.kind === payment.kind),
  );
  if (!inPayout) return undefined;
  return inPayout.status === 'paid'
    ? `The driver has already been paid for this (${inPayout.id}), so it cannot be refunded here.`
    : `The driver's share is in payout ${inPayout.id}, which is waiting to be paid. Cancel that payout first.`;
}

export type PaymentResult =
  | { ok: true; payment: Payment }
  | { ok: false; error: string };

// Refunding the full amount of a payment, with a reason. The payment passed in
// is never changed.
export function refund(
  payment: Payment,
  adminName: string,
  reason: string,
  nowIso: string,
  payouts: Payout[],
): PaymentResult {
  if (payment.status === 'refunded') return { ok: false, error: 'This payment was already refunded.' };
  if (payment.status === 'pending')
    return { ok: false, error: 'This payment is still waiting for the customer, so there is nothing to refund yet.' };
  if (payment.status === 'failed')
    return { ok: false, error: 'This payment never went through, so there is nothing to refund.' };

  const text = reason.trim();
  if (text.length < MIN_REFUND_REASON)
    return { ok: false, error: `Give a reason of at least ${MIN_REFUND_REASON} characters.` };
  if (text.length > MAX_REFUND_REASON)
    return { ok: false, error: `Keep the reason under ${MAX_REFUND_REASON} characters.` };

  const block = refundBlock(payment, payouts);
  if (block) return { ok: false, error: block };

  return {
    ok: true,
    payment: { ...payment, status: 'refunded', refund: { at: nowIso, by: adminName, reason: text } },
  };
}

// ---- CSV export ----

// A cell that starts with = + - @ can run as a formula when the file is opened
// in a spreadsheet. A leading apostrophe stops that.
const safe = (value: string) => (/^[=+\-@\t\r]/.test(value) ? `'${value}` : value);

const cell = (value: string | number | undefined) => {
  const text = typeof value === 'number' ? String(value) : safe(value ?? '');
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

export function paymentsCsv(payments: Payment[]): string {
  const header = [
    'Payment', 'Created', 'Completed', 'Type', 'Request', 'Customer', 'Phone',
    'Method', 'Amount (RWF)', 'Status', 'Reference', 'Failure reason', 'Refund reason',
  ];
  const rows = payments.map((p) =>
    [
      p.id, p.createdAt, p.completedAt, paymentKindLabels[p.kind], p.requestId, p.customerName,
      p.phone, methodLabels[p.method], p.amount, paymentStatusLabels[p.status], p.reference,
      p.failureReason, p.refund?.reason,
    ].map(cell).join(','),
  );
  return [header.map(cell).join(','), ...rows].join('\r\n') + '\r\n';
}
