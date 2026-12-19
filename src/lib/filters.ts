import { isActive, lastEventAt, tripStatuses } from './deliveries';
import type { Delivery, Review, ReviewKind, ReviewStatus, TripStatus } from './types';

export type SearchParams = Record<string, string | string[] | undefined>;

const first = (value: string | string[] | undefined) =>
  Array.isArray(value) ? value[0] : value;

const reviewKinds: readonly ReviewKind[] = ['shop', 'restaurant', 'driver'];
const reviewStatuses: readonly ReviewStatus[] = [
  'pending',
  'approved',
  'rejected',
];

export type ReviewFilter = {
  status: ReviewStatus | 'all';
  kind?: ReviewKind;
  q: string;
};

// Reads the address bar. Anything unexpected falls back to the default view, so
// a hand-edited link can never break the page. The queue opens on what is
// waiting.
export function parseReviewFilter(params: SearchParams): ReviewFilter {
  const status = first(params.status);
  const kind = first(params.kind);
  return {
    status:
      status === 'all'
        ? 'all'
        : reviewStatuses.includes(status as ReviewStatus)
          ? (status as ReviewStatus)
          : 'pending',
    kind: reviewKinds.includes(kind as ReviewKind)
      ? (kind as ReviewKind)
      : undefined,
    q: (first(params.q) ?? '').trim().slice(0, 80),
  };
}

const matches = (text: string[], q: string) => {
  const needle = q.toLowerCase();
  return !needle || text.some((part) => part.toLowerCase().includes(needle));
};

// Waiting registrations come oldest first so nobody waits forever. Decided ones
// come newest first.
export function filterReviews(reviews: Review[], filter: ReviewFilter): Review[] {
  const shown = reviews.filter(
    (review) =>
      (filter.status === 'all' || review.status === filter.status) &&
      (!filter.kind || review.kind === filter.kind) &&
      matches(
        [
          review.name,
          review.applicant,
          review.phone,
          review.address,
          review.id,
          review.category ?? '',
          review.vehicle ?? '',
        ],
        filter.q,
      ),
  );
  const direction = filter.status === 'pending' ? 1 : -1;
  return shown.sort(
    (a, b) =>
      direction * (Date.parse(a.submittedAt) - Date.parse(b.submittedAt)),
  );
}

export type DeliveryFilter = {
  status: TripStatus | 'active' | 'all';
  q: string;
};

export function parseDeliveryFilter(params: SearchParams): DeliveryFilter {
  const status = first(params.status);
  return {
    status:
      status === 'all' || status === 'active'
        ? status
        : tripStatuses.includes(status as TripStatus)
          ? (status as TripStatus)
          : 'active',
    q: (first(params.q) ?? '').trim().slice(0, 80),
  };
}

// Most recently moved first.
export function filterDeliveries(
  deliveries: Delivery[],
  filter: DeliveryFilter,
): Delivery[] {
  return deliveries
    .filter(
      (delivery) =>
        (filter.status === 'all' ||
          (filter.status === 'active'
            ? isActive(delivery)
            : delivery.status === filter.status)) &&
        matches(
          [
            delivery.id,
            delivery.customer.name,
            delivery.customer.phone,
            delivery.driver.name,
            delivery.pickup,
            delivery.destination,
          ],
          filter.q,
        ),
    )
    .sort(
      (a, b) => Date.parse(lastEventAt(b)) - Date.parse(lastEventAt(a)),
    );
}

// A link back to the same list with some filters changed. Empty values are
// dropped so the address stays tidy.
export function listHref(
  path: string,
  current: Record<string, string | undefined>,
  changes: Record<string, string | undefined>,
) {
  const merged = { ...current, ...changes };
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(merged))
    if (value) query.set(key, value);
  const text = query.toString();
  return text ? `${path}?${text}` : path;
}
