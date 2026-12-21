import { connection } from 'next/server';

import { appendAudit, filterAudit, type AuditFilter } from '../audit';
import { driverFromReview, merchantFromReview } from '../accounts';
import { OWNER_ID, ownerEmail, requireAdmin, requirePermission } from '../auth';
import { isActive, lastEventAt } from '../deliveries';
import {
  filterDeliveries,
  filterReviews,
  type DeliveryFilter,
  type ReviewFilter,
} from '../filters';
import { can } from '../permissions';
import {
  filterPayments,
  paymentsCsv,
  refund,
  refundBlock,
  summarizePayments,
  type PaymentFilter,
} from '../payments';
import { cancelPayout, createPayout, markPaid, owedByDriver, owedLines, summarizePayouts } from '../payouts';
import {
  customerStats,
  driverStats,
  filterPeople,
  reactivate,
  suspend,
  suspensionBlock,
  type PeopleFilter,
} from '../people';
import { decideReview, type Decision } from '../reviews';
import { hashPassword, verifyPassword } from '../password';
import {
  changeRole,
  createStaff,
  passwordChangeProblem,
  setActive,
  type NewStaff,
} from '../staff';
import { dashboardStats } from '../stats';
import type {
  Admin,
  AuditAction,
  AuditTarget,
  Delivery,
  Permission,
  Review,
  Role,
} from '../types';
import { getStore } from './store';

// Everything the pages read or change goes through here.
//
// * Every function first checks who is signed in and what their role allows, so
//   no data is fetched for anyone else. That check has to live here and not only
//   in the layout: a layout and the page inside it render side by side, so a
//   layout check alone would not stop a page from reading data.
// * Every change is written to the audit log in the same step as the change, so
//   nothing can change without a record.
// * Each function waits for a real request, so pages show current data instead
//   of a copy frozen when the site was built.

export type Outcome = { ok: true } | { ok: false; error: string };
const denied = { ok: false as const, error: 'You do not have permission to do that.' };

// For changes: no redirect, just a clear "no" the form can show.
async function actor(permission: Permission): Promise<Admin | undefined> {
  const admin = await requireAdmin();
  await connection();
  return can(admin.role, permission) ? admin : undefined;
}

const stamp = () => new Date().toISOString();

function record(
  admin: Admin,
  action: AuditAction,
  target: { type: AuditTarget; id: string; label: string },
  detail?: string,
) {
  const store = getStore();
  store.audit = appendAudit(store.audit, admin, action, target, stamp(), detail);
}

// ---------------- Registrations ----------------

export async function listReviews(
  filter: ReviewFilter,
): Promise<{ reviews: Review[]; nowMs: number }> {
  await requirePermission('reviews.view');
  await connection();
  return { reviews: filterReviews(getStore().reviews, filter), nowMs: Date.now() };
}

export async function getReview(id: string): Promise<Review | undefined> {
  await requirePermission('reviews.view');
  await connection();
  return getStore().reviews.find((review) => review.id === id);
}

// Approving also opens the account: a driver gets a driver account and a shop or
// restaurant gets its own, ready to use.
export async function decide(
  id: string,
  decision: Decision,
  reason: string,
): Promise<Outcome> {
  const admin = await actor('reviews.decide');
  if (!admin) return denied;
  const store = getStore();
  const index = store.reviews.findIndex((review) => review.id === id);
  if (index === -1) return { ok: false, error: 'That registration no longer exists.' };

  const now = stamp();
  const result = decideReview(store.reviews[index], decision, admin.name, reason, now);
  if (!result.ok) return result;
  store.reviews[index] = result.review;

  if (decision === 'approve') {
    const review = result.review;
    if (review.kind === 'driver')
      store.drivers.push(driverFromReview(review, store.drivers.map((d) => d.id), now));
    else
      store.merchants.push(merchantFromReview(review, store.merchants.map((m) => m.id), now));
  }

  record(
    admin,
    decision === 'approve' ? 'review.approve' : 'review.reject',
    { type: 'review', id, label: result.review.name },
    decision === 'reject' ? result.review.reason : undefined,
  );
  return { ok: true };
}

// ---------------- Deliveries ----------------

export async function listDeliveries(
  filter: DeliveryFilter,
): Promise<{ deliveries: Delivery[]; nowMs: number }> {
  await requirePermission('deliveries.view');
  await connection();
  return { deliveries: filterDeliveries(getStore().deliveries, filter), nowMs: Date.now() };
}

export async function getDelivery(id: string): Promise<Delivery | undefined> {
  await requirePermission('deliveries.view');
  await connection();
  return getStore().deliveries.find((delivery) => delivery.id === id);
}

// ---------------- Dashboard ----------------

// Each part only comes back for roles allowed to see it.
export async function getDashboard() {
  const admin = await requireAdmin();
  await connection();
  const { reviews, deliveries, payments } = getStore();
  const nowMs = Date.now();
  const seesReviews = can(admin.role, 'reviews.view');
  const seesDeliveries = can(admin.role, 'deliveries.view');
  const seesPayments = can(admin.role, 'payments.view');
  return {
    nowMs,
    admin,
    stats: dashboardStats(
      seesReviews ? reviews : [],
      seesDeliveries ? deliveries : [],
      seesPayments ? payments : [],
      nowMs,
    ),
    seesReviews,
    seesDeliveries,
    seesPayments,
    // The registrations that have waited longest come first.
    waiting: seesReviews
      ? reviews
          .filter((review) => review.status === 'pending')
          .sort((a, b) => Date.parse(a.submittedAt) - Date.parse(b.submittedAt))
          .slice(0, 5)
      : [],
    failedPayments: seesPayments
      ? payments
          .filter((p) => p.status === 'failed')
          .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
          .slice(0, 5)
      : [],
    inProgress: seesDeliveries
      ? deliveries
          .filter(isActive)
          .sort((a, b) => Date.parse(lastEventAt(b)) - Date.parse(lastEventAt(a)))
          .slice(0, 6)
      : [],
  };
}

// ---------------- People ----------------

export async function listCustomers(filter: PeopleFilter) {
  await requirePermission('people.view');
  await connection();
  const { customers, deliveries, payments } = getStore();
  return filterPeople(customers, filter, (c) => [c.email ?? '']).map((customer) => ({
    customer,
    stats: customerStats(customer.id, deliveries, payments),
  }));
}

export async function getCustomer(id: string) {
  await requirePermission('people.view');
  await connection();
  const { customers, deliveries, payments } = getStore();
  const customer = customers.find((c) => c.id === id);
  if (!customer) return undefined;
  return {
    customer,
    stats: customerStats(id, deliveries, payments),
    deliveries: deliveries
      .filter((d) => d.customer.id === id)
      .sort((a, b) => Date.parse(lastEventAt(b)) - Date.parse(lastEventAt(a))),
  };
}

export async function listDrivers(filter: PeopleFilter) {
  await requirePermission('people.view');
  await connection();
  const { drivers, deliveries, payments } = getStore();
  return filterPeople(drivers, filter, (d) => [d.vehicle, d.plate]).map((driver) => ({
    driver,
    stats: driverStats(driver.id, deliveries, payments),
  }));
}

export async function getDriver(id: string) {
  await requirePermission('people.view');
  await connection();
  const { drivers, deliveries, payments } = getStore();
  const driver = drivers.find((d) => d.id === id);
  if (!driver) return undefined;
  return {
    driver,
    stats: driverStats(id, deliveries, payments),
    deliveries: deliveries
      .filter((d) => d.driver.id === id)
      .sort((a, b) => Date.parse(lastEventAt(b)) - Date.parse(lastEventAt(a))),
  };
}

export async function listMerchants(filter: PeopleFilter, kind?: 'shop' | 'restaurant') {
  await requirePermission('people.view');
  await connection();
  return filterPeople(
    getStore().merchants.filter((m) => !kind || m.kind === kind),
    filter,
    (m) => [m.name, m.owner, m.category, m.address],
  );
}

export async function getMerchant(id: string) {
  await requirePermission('people.view');
  await connection();
  return getStore().merchants.find((m) => m.id === id);
}

export type AccountKind = 'customer' | 'driver' | 'merchant';

// Switching an account off or back on. Both are recorded with who did it, and a
// suspension always carries its reason.
export async function setAccountStatus(
  kind: AccountKind,
  id: string,
  change: 'suspend' | 'reactivate',
  reason: string,
): Promise<Outcome> {
  const admin = await actor('people.suspend');
  if (!admin) return denied;
  const store = getStore();
  const now = stamp();

  const list =
    kind === 'customer' ? store.customers : kind === 'driver' ? store.drivers : store.merchants;
  const index = list.findIndex((p) => p.id === id);
  if (index === -1) return { ok: false, error: 'That account no longer exists.' };
  const person = list[index];

  if (kind === 'driver' && change === 'suspend') {
    const block = suspensionBlock(id, store.deliveries);
    if (block) return { ok: false, error: block };
  }

  const result = change === 'suspend' ? suspend(person, admin.name, reason, now) : reactivate(person);
  if (!result.ok) return result;
  (list as (typeof person)[])[index] =
    kind === 'driver' && change === 'suspend'
      ? { ...result.person, online: false } as typeof person
      : result.person;

  record(
    admin,
    change === 'suspend' ? 'person.suspend' : 'person.reactivate',
    { type: kind, id, label: person.name },
    change === 'suspend' ? reason.trim() : undefined,
  );
  return { ok: true };
}

// ---------------- Staff ----------------

export async function listStaff() {
  const admin = await requirePermission('staff.manage');
  await connection();
  type Row = {
    id: string; name: string; email: string; role: Role; active: boolean;
    createdAt?: string; lastSignInAt?: string; fixed: boolean;
  };
  // The owner comes from the site settings, so it is shown but cannot be edited.
  const owner: Row = {
    id: OWNER_ID, name: 'Rides Admin', email: ownerEmail() ?? '', role: 'owner', active: true, fixed: true,
  };
  const staff: Row[] = getStore().staff.map((a) => ({
    id: a.id, name: a.name, email: a.email, role: a.role, active: a.active,
    createdAt: a.createdAt, lastSignInAt: a.lastSignInAt, fixed: false,
  }));
  return { me: admin, accounts: [owner, ...staff] };
}

export async function createStaffAccount(input: NewStaff): Promise<Outcome> {
  const admin = await actor('staff.manage');
  if (!admin) return denied;
  const store = getStore();
  const result = createStaff(input, store.staff, admin, stamp(), ownerEmail());
  if (!result.ok) return result;
  store.staff.push(result.value);
  record(admin, 'staff.create', { type: 'staff', id: result.value.id, label: result.value.name }, `Role: ${result.value.role}`);
  return { ok: true };
}

export async function changeStaffRole(id: string, role: string): Promise<Outcome> {
  const admin = await actor('staff.manage');
  if (!admin) return denied;
  const store = getStore();
  const before = store.staff.find((a) => a.id === id);
  const result = changeRole(store.staff, admin, id, role);
  if (!result.ok) return result;
  store.staff = result.value;
  record(admin, 'staff.change_role', { type: 'staff', id, label: before?.name ?? id }, `${before?.role} to ${role}`);
  return { ok: true };
}

export async function setStaffActive(id: string, active: boolean): Promise<Outcome> {
  const admin = await actor('staff.manage');
  if (!admin) return denied;
  const store = getStore();
  const before = store.staff.find((a) => a.id === id);
  const result = setActive(store.staff, admin, id, active);
  if (!result.ok) return result;
  store.staff = result.value;
  record(admin, active ? 'staff.reactivate' : 'staff.deactivate', { type: 'staff', id, label: before?.name ?? id });
  return { ok: true };
}

// ---------------- Audit log ----------------

export async function listAudit(filter: AuditFilter) {
  await requirePermission('audit.view');
  await connection();
  return { entries: filterAudit(getStore().audit, filter), nowMs: Date.now() };
}

// ---------------- Signing out ----------------

export async function recordSignOut(admin: Admin) {
  await connection();
  record(admin, 'auth.sign_out', { type: 'session', id: admin.id, label: admin.name });
}

// ---------------- Payments ----------------

export async function listPayments(filter: PaymentFilter) {
  await requirePermission('payments.view');
  await connection();
  const { payments, deliveries } = getStore();
  const nowMs = Date.now();
  const shown = filterPayments(payments, filter, nowMs);
  return { payments: shown, summary: summarizePayments(shown, deliveries), nowMs };
}

export async function getPayment(id: string) {
  await requirePermission('payments.view');
  await connection();
  const { payments, deliveries, payouts } = getStore();
  const payment = payments.find((p) => p.id === id);
  if (!payment) return undefined;
  return {
    payment,
    delivery: deliveries.find((d) => d.id === payment.requestId),
    block: refundBlock(payment, payouts),
  };
}

// Refunding the full amount of a payment. Recorded with who and why. The
// payment is only refunded in the admin here: the real refund to the customer's
// Mobile Money wallet has to be made by the backend.
export async function refundPayment(id: string, reason: string): Promise<Outcome> {
  const admin = await actor('payments.refund');
  if (!admin) return denied;
  const store = getStore();
  const index = store.payments.findIndex((p) => p.id === id);
  if (index === -1) return { ok: false, error: 'That payment no longer exists.' };
  const result = refund(store.payments[index], admin.name, reason, stamp(), store.payouts);
  if (!result.ok) return result;
  store.payments[index] = result.payment;
  record(
    admin, 'payment.refund',
    { type: 'payment', id, label: `${id} · ${result.payment.customerName}` },
    result.payment.refund?.reason,
  );
  return { ok: true };
}

// The CSV for whatever the filter shows. Exporting is itself recorded, because
// it takes customers' phone numbers out of the system.
export async function exportPayments(
  filter: PaymentFilter,
): Promise<{ ok: true; csv: string; count: number } | { ok: false; error: string }> {
  const admin = await actor('payments.export');
  if (!admin) return { ok: false, error: denied.error };
  const shown = filterPayments(getStore().payments, filter, Date.now());
  record(
    admin, 'payment.export',
    { type: 'payment', id: 'export', label: `${shown.length} payments` },
    `Period: ${filter.period}, status: ${filter.status}, type: ${filter.kind}${filter.q ? `, search: ${filter.q}` : ''}`,
  );
  return { ok: true, csv: paymentsCsv(shown), count: shown.length };
}

// ---------------- Payouts ----------------

export async function listPayouts() {
  await requirePermission('payouts.view');
  await connection();
  const { drivers, deliveries, payments, payouts } = getStore();
  const nowMs = Date.now();
  const owed = owedByDriver(drivers, deliveries, payments, payouts);
  return {
    owed,
    payouts: [...payouts].sort(
      (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt) || b.id.localeCompare(a.id, undefined, { numeric: true }),
    ),
    summary: summarizePayouts(owed, payouts, nowMs - 30 * 86_400_000),
    nowMs,
  };
}

export async function getPayout(id: string) {
  await requirePermission('payouts.view');
  await connection();
  return getStore().payouts.find((p) => p.id === id);
}

// Puts everything a driver is owed into one payout. It then waits to be paid.
export async function createPayoutFor(driverId: string): Promise<Outcome> {
  const admin = await actor('payouts.manage');
  if (!admin) return denied;
  const store = getStore();
  const driver = store.drivers.find((d) => d.id === driverId);
  if (!driver) return { ok: false, error: 'That driver no longer exists.' };
  const lines = owedLines(driverId, store.deliveries, store.payments, store.payouts);
  const result = createPayout(driver, lines, admin.name, stamp(), store.payouts);
  if (!result.ok) return result;
  store.payouts.push(result.payout);
  record(admin, 'payout.create', { type: 'payout', id: result.payout.id, label: `${result.payout.id} · ${driver.name}` });
  return { ok: true };
}

export async function markPayoutPaid(id: string, reference: string): Promise<Outcome> {
  const admin = await actor('payouts.manage');
  if (!admin) return denied;
  const store = getStore();
  const index = store.payouts.findIndex((p) => p.id === id);
  if (index === -1) return { ok: false, error: 'That payout no longer exists.' };
  const result = markPaid(store.payouts[index], reference, admin.name, stamp());
  if (!result.ok) return result;
  store.payouts[index] = result.payout;
  record(admin, 'payout.paid', { type: 'payout', id, label: `${id} · ${result.payout.driverName}` }, result.payout.reference);
  return { ok: true };
}

export async function cancelPayoutById(id: string, reason: string): Promise<Outcome> {
  const admin = await actor('payouts.manage');
  if (!admin) return denied;
  const store = getStore();
  const index = store.payouts.findIndex((p) => p.id === id);
  if (index === -1) return { ok: false, error: 'That payout no longer exists.' };
  const result = cancelPayout(store.payouts[index], reason, admin.name, stamp());
  if (!result.ok) return result;
  store.payouts[index] = result.payout;
  record(admin, 'payout.cancel', { type: 'payout', id, label: `${id} · ${result.payout.driverName}` }, result.payout.cancelReason);
  return { ok: true };
}

// ---------------- Own account ----------------

// Staff change their own password here. The owner's password comes from the
// site settings, so it is changed there.
export async function changeMyPassword(
  current: string,
  next: string,
  confirm: string,
): Promise<Outcome> {
  const admin = await requireAdmin();
  await connection();
  if (admin.id === OWNER_ID)
    return { ok: false, error: 'The owner’s password is set in the site settings.' };
  const store = getStore();
  const account = store.staff.find((a) => a.id === admin.id);
  if (!account) return { ok: false, error: 'Sign in again to change your password.' };

  const problem = passwordChangeProblem(
    verifyPassword(current, account.passwordHash),
    next,
    confirm,
    current,
  );
  if (problem) return { ok: false, error: problem };

  account.passwordHash = hashPassword(next);
  record(admin, 'auth.password_change', { type: 'session', id: admin.id, label: admin.name });
  return { ok: true };
}
