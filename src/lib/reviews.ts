import type { Review, ReviewKind, ReviewStatus } from './types';

export const reviewKindLabels: Record<ReviewKind, string> = {
  shop: 'Shop',
  restaurant: 'Restaurant',
  driver: 'Driver',
};

export const reviewStatusLabels: Record<ReviewStatus, string> = {
  pending: 'Awaiting review',
  approved: 'Approved',
  rejected: 'Rejected',
};

export const MIN_REASON_LENGTH = 5;
export const MAX_REASON_LENGTH = 300;

export type Decision = 'approve' | 'reject';

export type DecisionResult =
  | { ok: true; review: Review }
  | { ok: false; error: string };

// Approving or rejecting a registration. Only a registration that is still
// waiting can be decided, and a rejection must tell the applicant why. The
// review passed in is never changed.
export function decideReview(
  review: Review,
  decision: Decision,
  adminName: string,
  reason: string,
  nowIso: string,
): DecisionResult {
  if (review.status !== 'pending')
    return {
      ok: false,
      error: `This registration was already ${review.status}.`,
    };
  if (!adminName.trim())
    return { ok: false, error: 'Sign in again to make this decision.' };

  const text = reason.trim();
  if (decision === 'reject') {
    if (text.length < MIN_REASON_LENGTH)
      return {
        ok: false,
        error: `Tell the applicant why, in at least ${MIN_REASON_LENGTH} characters.`,
      };
    if (text.length > MAX_REASON_LENGTH)
      return {
        ok: false,
        error: `Keep the reason under ${MAX_REASON_LENGTH} characters.`,
      };
  }

  return {
    ok: true,
    review: {
      ...review,
      status: decision === 'approve' ? 'approved' : 'rejected',
      decidedAt: nowIso,
      decidedBy: adminName,
      reason: decision === 'reject' ? text : undefined,
    },
  };
}
