import { completedAt, isActive } from './deliveries';
import { earningLines } from './payouts';
import type {
  AccountStatus,
  Delivery,
  Payment,
  Suspension,
} from './types';

type Suspendable = { status: AccountStatus; suspension?: Suspension };

export type PersonResult<T> = { ok: true; person: T } | { ok: false; error: string };

export const MIN_SUSPENSION_REASON = 5;
export const MAX_SUSPENSION_REASON = 300;

// Switching an account off needs a reason, so there is always a record of why.
// The account passed in is never changed.
export function suspend<T extends Suspendable>(
  person: T,
  adminName: string,
  reason: string,
  nowIso: string,
): PersonResult<T> {
  if (person.status === 'suspended') return { ok: false, error: 'This account is already suspended.' };
  const text = reason.trim();
  if (text.length < MIN_SUSPENSION_REASON)
    return { ok: false, error: `Give a reason of at least ${MIN_SUSPENSION_REASON} characters.` };
  if (text.length > MAX_SUSPENSION_REASON)
    return { ok: false, error: `Keep the reason under ${MAX_SUSPENSION_REASON} characters.` };
  return {
    ok: true,
    person: { ...person, status: 'suspended', suspension: { at: nowIso, by: adminName, reason: text } },
  };
}

export function reactivate<T extends Suspendable>(person: T): PersonResult<T> {
  if (person.status === 'active') return { ok: false, error: 'This account is already active.' };
  return { ok: true, person: { ...person, status: 'active', suspension: undefined } };
}

// A driver in the middle of a delivery cannot be suspended: the parcel and the
// customer would be left stranded. Finish or reassign the delivery first.
export function suspensionBlock(driverId: string, deliveries: Delivery[]): string | undefined {
  const active = deliveries.filter((d) => d.driver.id === driverId && isActive(d)).length;
  return active > 0
    ? `This driver has ${active} ${active === 1 ? 'delivery' : 'deliveries'} in progress. Suspend after they are finished.`
    : undefined;
}

export type CustomerStats = {
  deliveries: number;
  completed: number;
  spent: number; // what they paid for deliveries, packaging included, minus refunds
  lastDeliveryAt?: string;
};

export function customerStats(
  customerId: string,
  deliveries: Delivery[],
  payments: Payment[],
): CustomerStats {
  const mine = deliveries.filter((d) => d.customer.id === customerId);
  const last = mine.map((d) => d.history[0].at).sort().at(-1);
  return {
    deliveries: mine.length,
    completed: mine.filter((d) => d.status === 'completed').length,
    spent: payments
      .filter((p) => p.customerId === customerId && p.kind === 'delivery' && p.status === 'succeeded')
      .reduce((sum, p) => sum + p.amount, 0),
    lastDeliveryAt: last,
  };
}

export type DriverStats = {
  deliveries: number;
  completed: number;
  active: number;
  earnings: number; // fare plus tips on completed deliveries, minus anything refunded
  ratingCount: number;
  averageRating?: number;
  lastCompletedAt?: string;
};

export function driverStats(
  driverId: string,
  deliveries: Delivery[],
  payments: Payment[],
): DriverStats {
  const mine = deliveries.filter((d) => d.driver.id === driverId);
  const done = mine.filter((d) => d.status === 'completed');
  const stars = done.flatMap((d) => (d.rating ? [d.rating.stars] : []));
  return {
    deliveries: mine.length,
    completed: done.length,
    active: mine.filter(isActive).length,
    earnings: earningLines(driverId, deliveries, payments).reduce((sum, l) => sum + l.amount, 0),
    ratingCount: stars.length,
    averageRating: stars.length
      ? Math.round((stars.reduce((a, b) => a + b, 0) / stars.length) * 10) / 10
      : undefined,
    lastCompletedAt: done.map((d) => completedAt(d)!).sort().at(-1),
  };
}

export type PeopleFilter = { status: AccountStatus | 'all'; q: string };

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export function parsePeopleFilter(params: Record<string, string | string[] | undefined>): PeopleFilter {
  const status = first(params.status);
  return {
    status: status === 'active' || status === 'suspended' ? status : 'all',
    q: (first(params.q) ?? '').trim().slice(0, 80),
  };
}

// Works for customers, drivers and shops alike. Suspended accounts sort first
// in the "all" view so they are easy to spot. Otherwise newest first.
export function filterPeople<T extends Suspendable & { id: string; name: string; phone: string; joinedAt: string }>(
  people: T[],
  filter: PeopleFilter,
  extraText: (person: T) => string[] = () => [],
): T[] {
  const needle = filter.q.toLowerCase();
  return people
    .filter(
      (p) =>
        (filter.status === 'all' || p.status === filter.status) &&
        (!needle || [p.id, p.name, p.phone, ...extraText(p)].some((t) => t.toLowerCase().includes(needle))),
    )
    .sort(
      (a, b) =>
        Number(b.status === 'suspended') - Number(a.status === 'suspended') ||
        Date.parse(b.joinedAt) - Date.parse(a.joinedAt),
    );
}
