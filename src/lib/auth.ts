import 'server-only';

import { createHash, timingSafeEqual } from 'node:crypto';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { connection } from 'next/server';

import { appendAudit } from './audit';
import { SESSION_COOKIE } from './constants';
import { getStore } from './data/store';
import { hashPassword, verifyPassword } from './password';
import { can } from './permissions';
import {
  clearFailures,
  keyFor,
  lockedFor,
  minutesText,
  recordFailure,
  type Attempts,
} from './ratelimit';
import {
  SESSION_HOURS,
  createSessionToken,
  readSessionToken,
} from './session';
import type { Admin, Permission } from './types';

// The owner signs in with the email and password from the site settings. Set
// ADMIN_EMAIL, ADMIN_PASSWORD and ADMIN_SESSION_SECRET in the environment.
// Outside production there are throwaway defaults so the app runs with no
// setup. In production, sign-in stays off until all three are set. The owner
// then adds everyone else from the Staff page.
const isProduction = process.env.NODE_ENV === 'production';

const settings = () => ({
  email: process.env.ADMIN_EMAIL ?? (isProduction ? undefined : 'admin@rides.test'),
  password: process.env.ADMIN_PASSWORD ?? (isProduction ? undefined : 'admin123'),
  secret:
    process.env.ADMIN_SESSION_SECRET ??
    (isProduction ? undefined : 'dev-only-secret-not-for-production-use'),
});

export const OWNER_ID = 'owner';
export const ownerEmail = () => settings().email;

export const signInConfigured = () => {
  const { email, password, secret } = settings();
  return Boolean(email && password && secret && secret.length >= 32);
};

const holder = globalThis as typeof globalThis & { __ridesAdminAttempts?: Attempts };

// Compares hashes, so the check takes the same time wherever the text differs.
const same = (a: string, b: string) =>
  timingSafeEqual(
    createHash('sha256').update(a).digest(),
    createHash('sha256').update(b).digest(),
  );

let decoyHash: string | undefined;

export type SignInResult = { ok: true; admin: Admin } | { ok: false; error: string };

// Checks an email and password against the owner and the staff accounts. Wrong
// answers all look the same, and five wrong tries lock that email for 15
// minutes. The lock is kept in memory, so a restart clears it.
export async function authenticate(email: string, password: string): Promise<SignInResult> {
  await connection();
  const store = getStore();
  const nowMs = Date.now();
  const key = keyFor(email);
  const attempts = holder.__ridesAdminAttempts ?? {};

  const locked = lockedFor(attempts, key, nowMs);
  if (locked > 0)
    return { ok: false, error: `Too many attempts. Try again in ${minutesText(locked)}.` };

  const config = settings();
  const normalized = email.trim().toLowerCase();
  let admin: Admin | undefined;

  if (config.email && config.password) {
    const ownerOk = same(normalized, config.email.toLowerCase()) && same(password, config.password);
    if (ownerOk)
      admin = { id: OWNER_ID, email: config.email, name: 'Rides Admin', role: 'owner' };
  }

  if (!admin) {
    const account = store.staff.find((a) => a.email === normalized && a.active);
    // Always do one hash check, even for an unknown email, so timing does not
    // reveal which emails exist.
    decoyHash ??= hashPassword('decoy-password-for-timing');
    const passwordOk = verifyPassword(password, account?.passwordHash ?? decoyHash);
    if (account && passwordOk) {
      admin = { id: account.id, email: account.email, name: account.name, role: account.role };
      account.lastSignInAt = new Date(nowMs).toISOString();
    }
  }

  if (!admin) {
    holder.__ridesAdminAttempts = recordFailure(attempts, key, nowMs);
    return { ok: false, error: 'That email and password do not match.' };
  }

  holder.__ridesAdminAttempts = clearFailures(attempts, key);
  store.audit = appendAudit(
    store.audit, admin, 'auth.sign_in',
    { type: 'session', id: admin.id, label: admin.name }, new Date(nowMs).toISOString(),
  );
  return { ok: true, admin };
}

export async function startSession(admin: Admin) {
  const { secret } = settings();
  if (!secret) throw new Error('Sign-in is not set up.');
  const token = createSessionToken(
    { id: admin.id, email: admin.email, name: admin.name }, secret, Date.now(),
  );
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: isProduction,
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_HOURS * 3600,
  });
}

export async function endSession() {
  (await cookies()).delete(SESSION_COOKIE);
}

// Who is signed in right now. The cookie only names the person. Their role and
// whether their account is still switched on are read fresh from the staff
// list, so changing a role or switching someone off takes effect immediately,
// even for a cookie that is already out there.
export async function getAdmin(): Promise<Admin | undefined> {
  // Read the cookie first, always. That makes this a request-time check, so the
  // answer can never be frozen when the site is built.
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const { secret, email: ownerAddress } = settings();
  if (!secret) return undefined;
  // Prefetching can read cookies but must not read the clock. This marks the
  // render as a real request, so the expiry check uses the true time.
  await connection();
  const session = readSessionToken(token, secret, Date.now());
  if (!session) return undefined;

  if (session.id === OWNER_ID)
    return ownerAddress && session.email.toLowerCase() === ownerAddress.toLowerCase()
      ? { id: OWNER_ID, email: ownerAddress, name: 'Rides Admin', role: 'owner' }
      : undefined;

  const account = getStore().staff.find((a) => a.id === session.id);
  return account && account.active
    ? { id: account.id, email: account.email, name: account.name, role: account.role }
    : undefined;
}

// Every page and every action calls one of these, because the route guard in
// proxy.ts only checks that a cookie exists.
export async function requireAdmin(): Promise<Admin> {
  const admin = await getAdmin();
  if (!admin) redirect('/login');
  return admin;
}

// For pages and reads: someone without the permission is sent to a plain
// "no access" page.
export async function requirePermission(permission: Permission): Promise<Admin> {
  const admin = await requireAdmin();
  if (!can(admin.role, permission)) redirect('/no-access');
  return admin;
}
