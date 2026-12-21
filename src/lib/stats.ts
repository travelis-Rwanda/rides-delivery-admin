import { completedAt, isActive, tripStatuses } from './deliveries';
import { startOfKigaliDay } from './time';
import type { Delivery, Payment, Review, TripStatus } from './types';

export type DashboardStats = {
  pendingReviews: { total: number; shop: number; restaurant: number; driver: number };
  activeDeliveries: { total: number; byStatus: Record<TripStatus, number> };
  completedToday: number;
  paidToday: number; // everything customers paid today, refunds not counted, in RWF
  failedPayments: number; // in the last 7 days
};

const DAY = 86_400_000;

export function dashboardStats(
  reviews: Review[],
  deliveries: Delivery[],
  payments: Payment[],
  nowMs: number,
): DashboardStats {
  const today = startOfKigaliDay(nowMs);
  const pending = reviews.filter((review) => review.status === 'pending');
  const active = deliveries.filter(isActive);

  const byStatus = Object.fromEntries(
    tripStatuses.map((status) => [
      status,
      active.filter((delivery) => delivery.status === status).length,
    ]),
  ) as Record<TripStatus, number>;

  return {
    pendingReviews: {
      total: pending.length,
      shop: pending.filter((review) => review.kind === 'shop').length,
      restaurant: pending.filter((review) => review.kind === 'restaurant').length,
      driver: pending.filter((review) => review.kind === 'driver').length,
    },
    activeDeliveries: { total: active.length, byStatus },
    completedToday: deliveries.filter((delivery) => {
      const at = completedAt(delivery);
      return at !== undefined && Date.parse(at) >= today;
    }).length,
    paidToday: payments
      .filter(
        (payment) =>
          payment.status === 'succeeded' &&
          Date.parse(payment.completedAt ?? payment.createdAt) >= today,
      )
      .reduce((sum, payment) => sum + payment.amount, 0),
    failedPayments: payments.filter(
      (payment) => payment.status === 'failed' && Date.parse(payment.createdAt) >= nowMs - 7 * DAY,
    ).length,
  };
}
