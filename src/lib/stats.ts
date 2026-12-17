import { completedAt, isActive, paidAt, tripStatuses } from './deliveries';
import { breakdownOf } from './deliveries';
import { startOfKigaliDay } from './time';
import type { Delivery, FailedPayment, Review, TripStatus } from './types';

export type DashboardStats = {
  pendingReviews: { total: number; shop: number; restaurant: number; driver: number };
  activeDeliveries: { total: number; byStatus: Record<TripStatus, number> };
  completedToday: number;
  paidToday: number; // everything customers paid today, in RWF
  failedPayments: number; // in the last 7 days
};

const DAY = 86_400_000;

export function dashboardStats(
  reviews: Review[],
  deliveries: Delivery[],
  failedPayments: FailedPayment[],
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
    paidToday: deliveries
      .filter((delivery) => Date.parse(paidAt(delivery)) >= today)
      .reduce((sum, delivery) => sum + breakdownOf(delivery).total, 0),
    failedPayments: failedPayments.filter(
      (payment) => Date.parse(payment.at) >= nowMs - 7 * DAY,
    ).length,
  };
}
