import type { Admin, AuditAction, AuditEntry, AuditTarget } from './types';

export const auditActionLabels: Record<AuditAction, string> = {
  'auth.sign_in': 'Signed in',
  'auth.sign_out': 'Signed out',
  'auth.password_change': 'Changed their password',
  'review.approve': 'Approved a registration',
  'review.reject': 'Rejected a registration',
  'person.suspend': 'Suspended an account',
  'person.reactivate': 'Reactivated an account',
  'staff.create': 'Added a staff account',
  'staff.change_role': 'Changed a staff role',
  'staff.deactivate': 'Switched off a staff account',
  'staff.reactivate': 'Switched on a staff account',
  'payment.refund': 'Refunded a payment',
  'payment.export': 'Exported payments',
  'payout.create': 'Created a driver payout',
  'payout.paid': 'Marked a payout as paid',
  'payout.cancel': 'Cancelled a payout',
};

// Filter groups for the audit page.
export const auditGroups = {
  all: { label: 'Everything', test: () => true },
  access: { label: 'Sign-ins', test: (a: AuditAction) => a.startsWith('auth.') },
  registrations: { label: 'Registrations', test: (a: AuditAction) => a.startsWith('review.') },
  people: { label: 'Account suspensions', test: (a: AuditAction) => a.startsWith('person.') },
  staff: { label: 'Staff changes', test: (a: AuditAction) => a.startsWith('staff.') },
  money: { label: 'Payments and payouts', test: (a: AuditAction) => a.startsWith('payment.') || a.startsWith('payout.') },
} as const;

export type AuditGroup = keyof typeof auditGroups;

export const MAX_AUDIT_ENTRIES = 1000;

// Builds one entry. The new list never loses an older entry unless it is past
// the cap, and then only the oldest go.
export function appendAudit(
  entries: AuditEntry[],
  actor: Pick<Admin, 'id' | 'name' | 'role'>,
  action: AuditAction,
  target: { type: AuditTarget; id: string; label: string },
  nowIso: string,
  detail?: string,
): AuditEntry[] {
  const entry: AuditEntry = {
    id: `AUD-${entries.length === 0 ? 1 : Number(entries[entries.length - 1].id.slice(4)) + 1}`,
    at: nowIso,
    actorId: actor.id,
    actorName: actor.name,
    actorRole: actor.role,
    action,
    targetType: target.type,
    targetId: target.id,
    targetLabel: target.label,
    detail: detail?.trim() || undefined,
  };
  const next = [...entries, entry];
  return next.length > MAX_AUDIT_ENTRIES ? next.slice(next.length - MAX_AUDIT_ENTRIES) : next;
}

export type AuditFilter = { group: AuditGroup; q: string };

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export function parseAuditFilter(params: Record<string, string | string[] | undefined>): AuditFilter {
  const group = first(params.group);
  return {
    group: group && group in auditGroups ? (group as AuditGroup) : 'all',
    q: (first(params.q) ?? '').trim().slice(0, 80),
  };
}

// Newest first.
export function filterAudit(entries: AuditEntry[], filter: AuditFilter): AuditEntry[] {
  const needle = filter.q.toLowerCase();
  return entries
    .filter(
      (entry) =>
        auditGroups[filter.group].test(entry.action) &&
        (!needle ||
          [entry.actorName, entry.targetLabel, entry.targetId, entry.detail ?? '', auditActionLabels[entry.action]]
            .some((text) => text.toLowerCase().includes(needle))),
    )
    .sort((a, b) => Date.parse(b.at) - Date.parse(a.at) || b.id.localeCompare(a.id, undefined, { numeric: true }));
}
