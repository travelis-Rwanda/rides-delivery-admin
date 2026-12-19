import type { DriverAccount, Merchant, Review, Vehicle } from './types';

const vehicleKind = (text: string | undefined): Vehicle => {
  const value = (text ?? '').toLowerCase();
  if (value.includes('moto')) return 'moto';
  if (value.includes('cab') || value.includes('car')) return 'cab';
  return 'hilux';
};

const nextNumber = (ids: string[], prefix: string) =>
  ids.reduce((highest, id) => {
    const n = id.startsWith(prefix) ? Number(id.slice(prefix.length)) : 0;
    return Number.isFinite(n) ? Math.max(highest, n) : highest;
  }, 0) + 1;

// Approving a driver's registration gives them a working driver account.
export function driverFromReview(
  review: Review,
  existingIds: string[],
  nowIso: string,
): DriverAccount {
  return {
    id: `driver-${nextNumber(existingIds, 'driver-')}`,
    name: review.name,
    phone: review.phone,
    vehicle: review.vehicle ?? 'Moto',
    vehicleKind: vehicleKind(review.vehicle),
    plate: '—',
    online: false,
    joinedAt: nowIso,
    status: 'active',
  };
}

// Approving a shop or restaurant opens its account, with an empty catalogue.
export function merchantFromReview(
  review: Review,
  existingIds: string[],
  nowIso: string,
): Merchant {
  return {
    id: `mer-${nextNumber(existingIds, 'mer-')}`,
    kind: review.kind === 'restaurant' ? 'restaurant' : 'shop',
    name: review.name,
    owner: review.applicant,
    phone: review.phone,
    category: review.category ?? 'General',
    address: review.address,
    joinedAt: nowIso,
    status: 'active',
    products: 0,
    ordersThisWeek: 0,
    fromReview: review.id,
  };
}
