import { breakdownForFare, type Breakdown } from './money';
import type { Delivery, TripStatus } from './types';

export const tripStatuses: readonly TripStatus[] = [
  'booked',
  'on-the-way',
  'in-transit',
  'delivered',
  'completed',
];

export const tripStatusLabels: Record<TripStatus, string> = {
  booked: 'Booked',
  'on-the-way': 'Driver on the way',
  'in-transit': 'In transit',
  delivered: 'Delivered',
  completed: 'Completed',
};

export const isActive = (delivery: Delivery) =>
  delivery.status !== 'completed';

// When the delivery last moved.
export const lastEventAt = (delivery: Delivery) =>
  delivery.history[delivery.history.length - 1].at;

// When the customer paid, which is when the delivery was booked.
export const paidAt = (delivery: Delivery) => delivery.history[0].at;

export const completedAt = (delivery: Delivery) =>
  delivery.history.find((event) => event.status === 'completed')?.at;

export const breakdownOf = (delivery: Delivery): Breakdown =>
  breakdownForFare(
    delivery.driverFare,
    delivery.packaging ? delivery.size : undefined,
  );

// What the driver keeps: their fare plus any tip. Fees, tax and packaging are
// never the driver's.
export const driverEarnings = (delivery: Delivery) =>
  delivery.driverFare + (delivery.tip ?? 0);
