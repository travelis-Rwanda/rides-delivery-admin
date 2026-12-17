import { hashPassword, passwordProblem } from './password';
import { isRole } from './permissions';
import type { Admin, Role, StaffAccount } from './types';

export type StaffResult<T> = { ok: true; value: T } | { ok: false; error: string };

const fail = (error: string): { ok: false; error: string } => ({ ok: false, error });
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type NewStaff = { name: string; email: string; role: string; password: string };

// What is wrong with a new staff account, or undefined when it can be created.
// `reservedEmail` is the owner's address from the site settings, which cannot be
// reused.
export function staffProblem(
  input: NewStaff,
  existing: StaffAccount[],
  reservedEmail?: string,
): string | undefined {
  const name = input.name.trim();
  const email = input.email.trim().toLowerCase();
  if (name.length < 2 || name.length > 80) return 'Enter a name between 2 and 80 characters.';
  if (email.length > 120 || !EMAIL.test(email)) return 'Enter a valid email address.';
  if (!isRole(input.role)) return 'Choose a role.';
  if (email === reservedEmail?.trim().toLowerCase() || existing.some((a) => a.email === email))
    return 'There is already an account with that email.';
  return passwordProblem(input.password);
}

export function createStaff(
  input: NewStaff,
  existing: StaffAccount[],
  actor: Pick<Admin, 'name'>,
  nowIso: string,
  reservedEmail?: string,
): StaffResult<StaffAccount> {
  const problem = staffProblem(input, existing, reservedEmail);
  if (problem) return fail(problem);
  const next =
    existing.reduce((highest, a) => Math.max(highest, Number(a.id.slice(4)) || 0), 0) + 1;
  return {
    ok: true,
    value: {
      id: `STF-${next}`,
      name: input.name.trim(),
      email: input.email.trim().toLowerCase(),
      role: input.role as Role,
      active: true,
      passwordHash: hashPassword(input.password),
      createdAt: nowIso,
      createdBy: actor.name,
    },
  };
}

// Nobody can change their own role or switch themselves off, so a mistake can
// never lock the only person who could fix it out of the system.
function target(accounts: StaffAccount[], actor: Pick<Admin, 'id'>, targetId: string) {
  const account = accounts.find((a) => a.id === targetId);
  if (!account) return fail('That staff account no longer exists.');
  if (account.id === actor.id) return fail('You cannot change your own account.');
  return account;
}

export function changeRole(
  accounts: StaffAccount[],
  actor: Pick<Admin, 'id'>,
  targetId: string,
  role: string,
): StaffResult<StaffAccount[]> {
  const account = target(accounts, actor, targetId);
  if ('ok' in account) return account;
  if (!isRole(role)) return fail('Choose a role.');
  if (account.role === role) return fail('That is already their role.');
  return { ok: true, value: accounts.map((a) => (a.id === targetId ? { ...a, role } : a)) };
}

export function setActive(
  accounts: StaffAccount[],
  actor: Pick<Admin, 'id'>,
  targetId: string,
  active: boolean,
): StaffResult<StaffAccount[]> {
  const account = target(accounts, actor, targetId);
  if ('ok' in account) return account;
  if (account.active === active)
    return fail(active ? 'That account is already on.' : 'That account is already off.');
  return { ok: true, value: accounts.map((a) => (a.id === targetId ? { ...a, active } : a)) };
}

// The checks for someone changing their own password. `currentIsRight` says
// whether the current password they typed matched.
export function passwordChangeProblem(
  currentIsRight: boolean,
  next: string,
  confirm: string,
  current: string,
): string | undefined {
  if (!currentIsRight) return 'Your current password is not right.';
  if (next !== confirm) return 'The two new passwords do not match.';
  if (next === current) return 'Choose a password different from the current one.';
  return passwordProblem(next);
}
