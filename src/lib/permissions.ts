import type { Permission, Role } from './types';

export const roleLabels: Record<Role, string> = {
  owner: 'Owner',
  reviewer: 'Reviewer',
  support: 'Support',
  finance: 'Finance',
};

export const roleDescriptions: Record<Role, string> = {
  owner: 'Everything, including staff accounts and the audit log.',
  reviewer: 'Approves or rejects registrations. Can view deliveries and people.',
  support: 'Handles customers and drivers. Can suspend and reactivate accounts.',
  finance: 'Read-only view of deliveries and people. Payments arrive in a later update.',
};

export const roles: readonly Role[] = ['owner', 'reviewer', 'support', 'finance'];

// What each role may do. Anything not listed is not allowed.
const grants: Record<Role, readonly Permission[]> = {
  owner: [
    'reviews.view',
    'reviews.decide',
    'deliveries.view',
    'people.view',
    'people.suspend',
    'staff.manage',
    'audit.view',
  ],
  reviewer: ['reviews.view', 'reviews.decide', 'deliveries.view', 'people.view'],
  support: ['reviews.view', 'deliveries.view', 'people.view', 'people.suspend'],
  finance: ['deliveries.view', 'people.view'],
};

export const can = (role: Role, permission: Permission) =>
  grants[role].includes(permission);

export const permissionsOf = (role: Role): readonly Permission[] => grants[role];

export const isRole = (value: unknown): value is Role =>
  typeof value === 'string' && (roles as readonly string[]).includes(value);
