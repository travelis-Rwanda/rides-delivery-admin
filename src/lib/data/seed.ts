import { appendAudit } from '../audit';
import { breakdownOf, tripStatuses } from '../deliveries';
import { breakdownForFare } from '../money';
import { hashPassword } from '../password';
import { createPayout, earningLines, markPaid } from '../payouts';
import type {
  AuditEntry,
  Customer,
  Delivery,
  DriverAccount,
  Merchant,
  StaffAccount,
  PackageSize,
  Payment,
  PaymentMethod,
  Payout,
  Review,
  TripStatus,
  Vehicle,
} from '../types';

export type SeedData = {
  reviews: Review[];
  deliveries: Delivery[];
  payments: Payment[];
  payouts: Payout[];
  customers: Customer[];
  drivers: DriverAccount[];
  merchants: Merchant[];
  staff: StaffAccount[];
  audit: AuditEntry[];
};

const drivers = {
  'driver-1': { id: 'driver-1', name: 'Eric N.', phone: '+250788100001', vehicle: 'Moto' },
  'driver-2': { id: 'driver-2', name: 'Aline U.', phone: '+250788100002', vehicle: 'Cab' },
  'driver-3': { id: 'driver-3', name: 'Jean Paul K.', phone: '+250788100003', vehicle: 'Pickup truck' },
} as const;

type DeliverySpec = {
  id: string;
  customer: number;
  driver: keyof typeof drivers;
  pickup: string;
  destination: string;
  size: PackageSize;
  vehicle: Vehicle;
  urgent?: boolean;
  packaging?: boolean;
  fare: number;
  method: PaymentMethod;
  status: TripStatus;
  bookedMinutesAgo: number;
  // Minutes between steps: to on-the-way, in-transit, delivered, completed.
  gaps: [number, number, number, number];
  confirmedPickup?: boolean;
  tip?: number;
  rating?: { stars: number; review: string };
};

const specs: DeliverySpec[] = [
  { id: 'DLV-1001', customer: 0, driver: 'driver-1', pickup: 'Kimironko Market', destination: 'Kacyiru, near the Parliament', size: 'Small', vehicle: 'moto', fare: 2500, method: 'mtn_momo', status: 'booked', bookedMinutesAgo: 4, gaps: [3, 12, 15, 5] },
  { id: 'DLV-1002', customer: 3, driver: 'driver-2', pickup: 'Nyabugogo Taxi Park', destination: 'Kicukiro Centre', size: 'Medium', vehicle: 'cab', packaging: true, fare: 4200, method: 'airtel_money', status: 'booked', bookedMinutesAgo: 9, gaps: [3, 12, 15, 5] },
  { id: 'DLV-1003', customer: 1, driver: 'driver-1', pickup: 'Remera, Giporoso', destination: 'Gikondo Industrial Park', size: 'Small', vehicle: 'moto', urgent: true, fare: 3000, method: 'mtn_momo', status: 'on-the-way', bookedMinutesAgo: 14, gaps: [4, 12, 15, 5] },
  { id: 'DLV-1004', customer: 4, driver: 'driver-3', pickup: 'Gisozi, Kinamba', destination: 'Kanombe Airport Road', size: 'Large', vehicle: 'hilux', fare: 15000, method: 'mtn_momo', status: 'on-the-way', bookedMinutesAgo: 25, gaps: [10, 20, 30, 5] },
  { id: 'DLV-1005', customer: 2, driver: 'driver-2', pickup: 'Kibagabaga Hospital', destination: 'Nyamirambo Stadium', size: 'Medium', vehicle: 'cab', fare: 3800, method: 'airtel_money', status: 'in-transit', bookedMinutesAgo: 38, gaps: [5, 10, 15, 5], confirmedPickup: true },
  { id: 'DLV-1006', customer: 5, driver: 'driver-1', pickup: 'Kacyiru Police Station', destination: 'Kimironko Market', size: 'Small', vehicle: 'moto', packaging: true, fare: 2200, method: 'mtn_momo', status: 'in-transit', bookedMinutesAgo: 30, gaps: [4, 8, 14, 5] },
  { id: 'DLV-1007', customer: 0, driver: 'driver-3', pickup: 'Masaka Construction Yard', destination: 'Remera Stadium', size: 'Large', vehicle: 'hilux', urgent: true, fare: 22000, method: 'mtn_momo', status: 'in-transit', bookedMinutesAgo: 55, gaps: [8, 15, 30, 5] },
  { id: 'DLV-1008', customer: 3, driver: 'driver-2', pickup: 'Kiyovu, Rue du Lac', destination: 'Nyarutarama Heights', size: 'Medium', vehicle: 'cab', fare: 3500, method: 'airtel_money', status: 'delivered', bookedMinutesAgo: 60, gaps: [5, 10, 25, 5], confirmedPickup: true },
  { id: 'DLV-1009', customer: 1, driver: 'driver-1', pickup: 'Gikondo Market', destination: 'Kicukiro Niboye', size: 'Small', vehicle: 'moto', fare: 2000, method: 'mtn_momo', status: 'delivered', bookedMinutesAgo: 48, gaps: [3, 9, 22, 5] },
  { id: 'DLV-1010', customer: 2, driver: 'driver-1', pickup: 'Remera Taxi Park', destination: 'Kanombe Barracks', size: 'Small', vehicle: 'moto', fare: 2800, method: 'mtn_momo', status: 'completed', bookedMinutesAgo: 120, gaps: [4, 10, 28, 6], confirmedPickup: true, tip: 500, rating: { stars: 5, review: 'Fast and careful. Thank you!' } },
  { id: 'DLV-1011', customer: 4, driver: 'driver-2', pickup: 'Nyabugogo Market', destination: 'Gisozi Memorial', size: 'Medium', vehicle: 'cab', packaging: true, fare: 4500, method: 'airtel_money', status: 'completed', bookedMinutesAgo: 200, gaps: [6, 12, 30, 8], tip: 1000, rating: { stars: 4, review: 'Good service, slightly late.' } },
  { id: 'DLV-1012', customer: 5, driver: 'driver-3', pickup: 'Kicukiro Sonatube', destination: 'Rusororo Warehouse', size: 'Large', vehicle: 'hilux', fare: 18000, method: 'mtn_momo', status: 'completed', bookedMinutesAgo: 340, gaps: [12, 25, 45, 10], rating: { stars: 5, review: '' } },
  { id: 'DLV-1013', customer: 0, driver: 'driver-1', pickup: 'Kacyiru, KG 7 Ave', destination: 'Remera Giporoso', size: 'Small', vehicle: 'moto', urgent: true, fare: 3200, method: 'mtn_momo', status: 'completed', bookedMinutesAgo: 1700, gaps: [3, 8, 20, 4], tip: 500, rating: { stars: 3, review: 'The parcel arrived but the box was dented.' } },
  { id: 'DLV-1014', customer: 3, driver: 'driver-2', pickup: 'Kimihurura', destination: 'Kibagabaga', size: 'Medium', vehicle: 'cab', fare: 3600, method: 'airtel_money', status: 'completed', bookedMinutesAgo: 2900, gaps: [5, 11, 26, 6] },
];

const iso = (ms: number) => new Date(ms).toISOString();

function buildDelivery(spec: DeliverySpec, nowMs: number): Delivery {
  const booked = nowMs - spec.bookedMinutesAgo * 60_000;
  const reached = tripStatuses.indexOf(spec.status);
  const history = [{ status: 'booked' as TripStatus, at: iso(booked) }];
  let at = booked;
  for (let i = 1; i <= reached; i++) {
    at += spec.gaps[i - 1] * 60_000;
    history.push({ status: tripStatuses[i], at: iso(at) });
  }
  const completed = spec.status === 'completed';
  const delivered = reached >= tripStatuses.indexOf('delivered');
  const inTransitAt = history[2]?.at;
  return {
    id: spec.id,
    customer: {
      id: customerSpecs[spec.customer].id,
      name: customerSpecs[spec.customer].name,
      phone: customerSpecs[spec.customer].phone,
    },
    driver: drivers[spec.driver],
    pickup: spec.pickup,
    destination: spec.destination,
    size: spec.size,
    vehicle: spec.vehicle,
    urgent: spec.urgent ?? false,
    packaging: spec.packaging ?? false,
    driverFare: spec.fare,
    paymentMethod: spec.method,
    status: spec.status,
    history,
    pickupConfirmedAt:
      spec.confirmedPickup && inTransitAt
        ? iso(Date.parse(inTransitAt) + 60_000)
        : undefined,
    hasProofPhoto: delivered,
    tip: completed ? spec.tip : undefined,
    rating:
      completed && spec.rating
        ? { ...spec.rating, at: iso(at + 5 * 60_000) }
        : undefined,
  };
}

type ReviewSpec = Omit<Review, 'submittedAt' | 'status'> & {
  minutesAgo: number;
  status?: Review['status'];
  decidedMinutesAgo?: number;
};

const reviewSpecs: ReviewSpec[] = [
  { id: 'REV-2001', kind: 'shop', name: 'Umucyo Electronics', applicant: 'Aimable Ndayisaba', phone: '+250788300001', category: 'Electronics', address: 'Kimironko, KG 11 Ave', minutesAgo: 3 * 24 * 60 },
  { id: 'REV-2002', kind: 'restaurant', name: 'Inka Grill', applicant: 'Beatrice Uwera', phone: '+250788300002', category: 'Grill and barbecue', address: 'Kacyiru, KG 5 Ave', minutesAgo: 2 * 24 * 60 + 300 },
  { id: 'REV-2003', kind: 'driver', name: 'Patrick Habimana', applicant: 'Patrick Habimana', phone: '+250722300003', vehicle: 'Moto', address: 'Remera, Kigali', minutesAgo: 2 * 24 * 60 },
  { id: 'REV-2004', kind: 'shop', name: 'Kigali Fresh Market', applicant: 'Solange Mukeshimana', phone: '+250733300004', category: 'Groceries', address: 'Remera, Giporoso', minutesAgo: 30 * 60 },
  { id: 'REV-2005', kind: 'restaurant', name: 'Mama Rose Kitchen', applicant: 'Rose Nyirahabimana', phone: '+250788300005', category: 'Rwandan cuisine', address: 'Gikondo, KK 15 Rd', minutesAgo: 26 * 60 },
  { id: 'REV-2006', kind: 'driver', name: 'Emmanuel Twagirayezu', applicant: 'Emmanuel Twagirayezu', phone: '+250789300006', vehicle: 'Cab', address: 'Kicukiro, Kigali', minutesAgo: 20 * 60 },
  { id: 'REV-2007', kind: 'shop', name: 'Isimbi Fashion House', applicant: 'Chantal Isimbi', phone: '+250728300007', category: 'Clothing', address: 'Nyarugenge, KN 3 Rd', minutesAgo: 9 * 60 },
  { id: 'REV-2008', kind: 'driver', name: 'Christine Uwimana', applicant: 'Christine Uwimana', phone: '+250788300008', vehicle: 'Moto', address: 'Gasabo, Kigali', minutesAgo: 5 * 60 },
  { id: 'REV-2009', kind: 'restaurant', name: 'Cafe Amahoro', applicant: 'Yves Kamanzi', phone: '+250722300009', category: 'Cafe', address: 'Kiyovu, KN 4 Ave', minutesAgo: 80 },
  { id: 'REV-2010', kind: 'shop', name: 'Gisimenti Pharmacy', applicant: 'Dr. Marie Kayitesi', phone: '+250788300010', category: 'Pharmacy', address: 'Remera, Gisimenti', minutesAgo: 6 * 24 * 60, status: 'approved', decidedMinutesAgo: 5 * 24 * 60 },
  { id: 'REV-2011', kind: 'restaurant', name: 'Nyamirambo Bites', applicant: 'Hassan Mugabo', phone: '+250733300011', category: 'Street food', address: 'Nyamirambo, KN 2 St', minutesAgo: 5 * 24 * 60, status: 'approved', decidedMinutesAgo: 4 * 24 * 60 },
  { id: 'REV-2012', kind: 'driver', name: 'Fabrice Mugenzi', applicant: 'Fabrice Mugenzi', phone: '+250789300012', vehicle: 'Cab', address: 'Kicukiro, Kigali', minutesAgo: 4 * 24 * 60, status: 'rejected', decidedMinutesAgo: 3 * 24 * 60, reason: 'The driving licence photo is unreadable. Please upload a clear photo and apply again.' },
  { id: 'REV-2013', kind: 'shop', name: 'QuickMart', applicant: 'Innocent Rwigema', phone: '+250728300013', category: 'Groceries', address: 'Kanombe, Kigali', minutesAgo: 7 * 24 * 60, status: 'rejected', decidedMinutesAgo: 6 * 24 * 60, reason: 'The business registration number does not match the owner’s name.' },
];

const failedSpecs = [
  { id: 'PAY-F1', requestId: 'req-7a21', customer: 'Diane Ingabire', amount: 3354, method: 'airtel_money' as const, reason: 'The customer declined the request on their phone.', minutesAgo: 35 },
  { id: 'PAY-F2', requestId: 'req-6c09', customer: 'Joseph Niyonzima', amount: 4854, method: 'mtn_momo' as const, reason: 'Not enough balance on the account.', minutesAgo: 3 * 60 },
  { id: 'PAY-F3', requestId: 'req-5e44', customer: 'Claude Mugisha', amount: 3354, method: 'mtn_momo' as const, reason: 'The request expired before it was approved.', minutesAgo: 26 * 60 },
  { id: 'PAY-F4', requestId: 'req-3b72', customer: 'Sandrine Mukamana', amount: 20454, method: 'mtn_momo' as const, reason: 'Wrong PIN entered too many times.', minutesAgo: 9 * 24 * 60 },
];

const DAY = 24 * 60;

// Customers, with the six who have deliveries first.
const customerSpecs: { id: string; name: string; phone: string; email?: string; joinedDaysAgo: number; suspended?: string }[] = [
  { id: 'cus-1', name: 'Grace Uwase', phone: '+250788200001', email: 'grace.uwase@example.rw', joinedDaysAgo: 160 },
  { id: 'cus-2', name: 'Claude Mugisha', phone: '+250722200002', joinedDaysAgo: 120 },
  { id: 'cus-3', name: 'Diane Ingabire', phone: '+250733200003', email: 'diane.i@example.rw', joinedDaysAgo: 98 },
  { id: 'cus-4', name: 'Olivier Nsengimana', phone: '+250789200004', joinedDaysAgo: 75 },
  { id: 'cus-5', name: 'Sandrine Mukamana', phone: '+250788200005', joinedDaysAgo: 51 },
  { id: 'cus-6', name: 'Joseph Niyonzima', phone: '+250728200006', joinedDaysAgo: 33 },
  { id: 'cus-7', name: 'Marie Claire Uwimana', phone: '+250788200007', email: 'mc.uwimana@example.rw', joinedDaysAgo: 20 },
  { id: 'cus-8', name: 'Eric Habyarimana', phone: '+250733200008', joinedDaysAgo: 12 },
  { id: 'cus-9', name: 'Aline Mutesi', phone: '+250722200009', joinedDaysAgo: 45, suspended: 'Repeated delivery requests that turned out to be fake.' },
  { id: 'cus-10', name: 'Jean Bosco Nkurunziza', phone: '+250789200010', joinedDaysAgo: 4 },
];

const driverSpecs: { id: string; name: string; phone: string; vehicle: string; kind: Vehicle; plate: string; online: boolean; joinedDaysAgo: number; suspended?: string }[] = [
  { id: 'driver-1', name: 'Eric N.', phone: '+250788100001', vehicle: 'Moto', kind: 'moto', plate: 'RE 482 K', online: true, joinedDaysAgo: 210 },
  { id: 'driver-2', name: 'Aline U.', phone: '+250788100002', vehicle: 'Cab', kind: 'cab', plate: 'RAF 210 B', online: true, joinedDaysAgo: 180 },
  { id: 'driver-3', name: 'Jean Paul K.', phone: '+250788100003', vehicle: 'Pickup truck', kind: 'hilux', plate: 'RAD 905 C', online: true, joinedDaysAgo: 150 },
  { id: 'driver-4', name: 'Samuel Rurangwa', phone: '+250722100004', vehicle: 'Moto', kind: 'moto', plate: 'RE 117 M', online: false, joinedDaysAgo: 70 },
  { id: 'driver-5', name: 'Josiane Mukashema', phone: '+250733100005', vehicle: 'Cab', kind: 'cab', plate: 'RAG 560 D', online: true, joinedDaysAgo: 40 },
  { id: 'driver-6', name: 'Theogene Bizimana', phone: '+250789100006', vehicle: 'Moto', kind: 'moto', plate: 'RE 903 P', online: false, joinedDaysAgo: 95, suspended: 'Several complaints about very late deliveries.' },
];

const merchantSpecs: { id: string; kind: 'shop' | 'restaurant'; name: string; owner: string; phone: string; category: string; address: string; joinedDaysAgo: number; products: number; orders: number; fromReview?: string; suspended?: string }[] = [
  { id: 'mer-1', kind: 'shop', name: 'Gisimenti Pharmacy', owner: 'Dr. Marie Kayitesi', phone: '+250788300010', category: 'Pharmacy', address: 'Remera, Gisimenti', joinedDaysAgo: 5, products: 86, orders: 14, fromReview: 'REV-2010' },
  { id: 'mer-2', kind: 'restaurant', name: 'Nyamirambo Bites', owner: 'Hassan Mugabo', phone: '+250733300011', category: 'Street food', address: 'Nyamirambo, KN 2 St', joinedDaysAgo: 4, products: 24, orders: 31, fromReview: 'REV-2011' },
  { id: 'mer-3', kind: 'shop', name: 'Kimironko Fresh Market', owner: 'Solange Uwamahoro', phone: '+250788300021', category: 'Groceries', address: 'Kimironko, KG 11 Ave', joinedDaysAgo: 140, products: 212, orders: 96 },
  { id: 'mer-4', kind: 'restaurant', name: 'Chez Lando', owner: 'Landry Mbonyi', phone: '+250722300022', category: 'Rwandan cuisine', address: 'Kacyiru, KG 7 Ave', joinedDaysAgo: 110, products: 38, orders: 122 },
  { id: 'mer-5', kind: 'shop', name: 'Tech Corner Kigali', owner: 'Patrick Niyitegeka', phone: '+250789300023', category: 'Electronics', address: 'Nyarugenge, KN 4 St', joinedDaysAgo: 60, products: 143, orders: 27 },
  { id: 'mer-6', kind: 'shop', name: 'Ubwiza Salon Supplies', owner: 'Claudine Uwase', phone: '+250733300024', category: 'Beauty', address: 'Kicukiro, KK 15 Rd', joinedDaysAgo: 85, products: 52, orders: 0, suspended: 'Selling items that are not allowed on the platform.' },
];

// A believable set of mock data, built relative to the time it is asked for so
// "just now" always looks recent. Demo staff accounts are only added when asked
// for, because they come with a known password.
export function buildSeed(nowMs: number, options: { demoStaff?: boolean } = {}): SeedData {
  const reviews: Review[] = reviewSpecs.map(({ minutesAgo, status, decidedMinutesAgo, ...rest }) => ({
    ...rest,
    submittedAt: iso(nowMs - minutesAgo * 60_000),
    status: status ?? 'pending',
    decidedAt:
      decidedMinutesAgo === undefined ? undefined : iso(nowMs - decidedMinutesAgo * 60_000),
    decidedBy: decidedMinutesAgo === undefined ? undefined : 'Rides Admin',
  }));

  const suspensionOf = (reason: string | undefined, daysAgo: number) =>
    reason ? { at: iso(nowMs - daysAgo * DAY * 60_000), by: 'Rides Admin', reason } : undefined;

  const customerList: Customer[] = customerSpecs.map((c) => {
    const suspension = suspensionOf(c.suspended, 6);
    return {
      id: c.id, name: c.name, phone: c.phone, email: c.email,
      joinedAt: iso(nowMs - c.joinedDaysAgo * DAY * 60_000),
      status: suspension ? 'suspended' : 'active', suspension,
    };
  });
  const driverList: DriverAccount[] = driverSpecs.map((d) => {
    const suspension = suspensionOf(d.suspended, 9);
    return {
      id: d.id, name: d.name, phone: d.phone, vehicle: d.vehicle, vehicleKind: d.kind,
      plate: d.plate, online: d.online && !suspension,
      joinedAt: iso(nowMs - d.joinedDaysAgo * DAY * 60_000),
      status: suspension ? 'suspended' : 'active', suspension,
    };
  });
  const merchantList: Merchant[] = merchantSpecs.map((m) => {
    const suspension = suspensionOf(m.suspended, 3);
    return {
      id: m.id, kind: m.kind, name: m.name, owner: m.owner, phone: m.phone,
      category: m.category, address: m.address, products: m.products,
      ordersThisWeek: m.orders, fromReview: m.fromReview,
      joinedAt: iso(nowMs - m.joinedDaysAgo * DAY * 60_000),
      status: suspension ? 'suspended' : 'active', suspension,
    };
  });

  const deliveries = specs.map((spec) => buildDelivery(spec, nowMs));

  // A provider-style reference such as MP261120.1043.A1042
  const reference = (method: PaymentMethod, atIso: string, n: number) => {
    const t = new Date(atIso);
    const two = (v: number) => String(v).padStart(2, '0');
    return `${method === 'mtn_momo' ? 'MP' : 'AM'}${two(t.getUTCFullYear() % 100)}${two(t.getUTCMonth() + 1)}${two(t.getUTCDate())}.${two(t.getUTCHours())}${two(t.getUTCMinutes())}.A${1000 + n}`;
  };
  const customerOf = (id: string) => customerSpecs.find((c) => c.id === id)!;

  const drafts: Omit<Payment, 'id'>[] = [];
  deliveries.forEach((d, i) => {
    const paidAt = d.history[0].at;
    drafts.push({
      kind: 'delivery', requestId: d.id, customerId: d.customer.id, customerName: d.customer.name,
      phone: d.customer.phone, amount: breakdownOf(d).total, method: d.paymentMethod, status: 'succeeded',
      createdAt: iso(Date.parse(paidAt) - 40_000), completedAt: paidAt, reference: reference(d.paymentMethod, paidAt, i),
    });
    if (d.tip) {
      const doneAt = iso(Date.parse(d.history[d.history.length - 1].at) + 120_000);
      drafts.push({
        kind: 'tip', requestId: d.id, customerId: d.customer.id, customerName: d.customer.name,
        phone: d.customer.phone, amount: d.tip, method: d.paymentMethod, status: 'succeeded',
        createdAt: iso(Date.parse(doneAt) - 30_000), completedAt: doneAt, reference: reference(d.paymentMethod, doneAt, 100 + i),
      });
    }
  });
  failedSpecs.forEach((f, i) => {
    const c = customerSpecs.find((x) => x.name === f.customer)!;
    drafts.push({
      kind: 'delivery', requestId: f.requestId, customerId: c.id, customerName: c.name, phone: c.phone,
      amount: f.amount, method: f.method, status: 'failed',
      createdAt: iso(nowMs - f.minutesAgo * 60_000), failureReason: f.reason,
    });
    void i;
  });
  const ben = customerOf('cus-8');
  drafts.push({
    kind: 'delivery', requestId: 'req-8e11', customerId: ben.id, customerName: ben.name, phone: ben.phone,
    amount: breakdownForFare(3000).total, method: 'mtn_momo', status: 'pending',
    createdAt: iso(nowMs - 80_000),
  });
  const refundedAt = nowMs - 2 * DAY * 60_000;
  const olivier = customerOf('cus-4');
  drafts.push({
    kind: 'delivery', requestId: 'req-4d33', customerId: olivier.id, customerName: olivier.name, phone: olivier.phone,
    amount: breakdownForFare(3500).total, method: 'airtel_money', status: 'refunded',
    createdAt: iso(refundedAt), completedAt: iso(refundedAt + 50_000), reference: reference('airtel_money', iso(refundedAt + 50_000), 77),
    refund: { at: iso(refundedAt + 4 * 3_600_000), by: 'Rides Admin', reason: 'The driver cancelled before pickup. Customer refunded in full.' },
  });
  const payments: Payment[] = drafts
    .sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt))
    .map((draft, index) => ({ id: `PAY-${1001 + index}`, ...draft }));

  // Two payouts already made: one paid, one waiting to be paid.
  const payouts: Payout[] = [];
  const addPayout = (driverId: string, deliveryId: string, createdMinutesAgo: number, paid?: { afterMinutes: number; reference: string }) => {
    const driver = driverList.find((d) => d.id === driverId)!;
    const lines = earningLines(driverId, deliveries, payments).filter((l) => l.deliveryId === deliveryId && l.kind === 'delivery');
    const made = createPayout(driver, lines, 'Rides Admin', iso(nowMs - createdMinutesAgo * 60_000), payouts);
    if (!made.ok) return;
    const finished = paid ? markPaid(made.payout, paid.reference, 'Rides Admin', iso(nowMs - (createdMinutesAgo - paid.afterMinutes) * 60_000)) : made;
    payouts.push(finished.ok ? finished.payout : made.payout);
  };
  addPayout('driver-2', 'DLV-1014', 1440, { afterMinutes: 30, reference: 'AM261209.1130.B4421' });
  addPayout('driver-3', 'DLV-1012', 180);

  const owner = { id: 'owner', name: 'Rides Admin', role: 'owner' as const };
  // The history of what the owner has already done, oldest first.
  const events: { at: number; run: (log: AuditEntry[]) => AuditEntry[] }[] = [
    ...reviewSpecs
      .filter((r) => r.decidedMinutesAgo !== undefined)
      .map((r) => ({
        at: nowMs - r.decidedMinutesAgo! * 60_000,
        run: (log: AuditEntry[]) =>
          appendAudit(
            log, owner, r.status === 'approved' ? 'review.approve' : 'review.reject',
            { type: 'review' as const, id: r.id, label: r.name },
            iso(nowMs - r.decidedMinutesAgo! * 60_000), r.reason,
          ),
      })),
    ...payments
      .filter((pay) => pay.refund)
      .map((pay) => ({
        at: Date.parse(pay.refund!.at),
        run: (log: AuditEntry[]) =>
          appendAudit(log, owner, 'payment.refund', { type: 'payment' as const, id: pay.id, label: `${pay.id} · ${pay.customerName}` }, pay.refund!.at, pay.refund!.reason),
      })),
    ...payouts.flatMap((po) => [
      {
        at: Date.parse(po.createdAt),
        run: (log: AuditEntry[]) =>
          appendAudit(log, owner, 'payout.create', { type: 'payout' as const, id: po.id, label: `${po.id} · ${po.driverName}` }, po.createdAt),
      },
      ...(po.status === 'paid'
        ? [{
            at: Date.parse(po.paidAt!),
            run: (log: AuditEntry[]) =>
              appendAudit(log, owner, 'payout.paid', { type: 'payout' as const, id: po.id, label: `${po.id} · ${po.driverName}` }, po.paidAt!, po.reference),
          }]
        : []),
    ]),
    ...[
      ...customerList.filter((c) => c.suspension).map((c) => ({ type: 'customer' as const, p: c })),
      ...driverList.filter((d) => d.suspension).map((d) => ({ type: 'driver' as const, p: d })),
      ...merchantList.filter((m) => m.suspension).map((m) => ({ type: 'merchant' as const, p: m })),
    ].map(({ type, p }) => ({
      at: Date.parse(p.suspension!.at),
      run: (log: AuditEntry[]) =>
        appendAudit(log, owner, 'person.suspend', { type, id: p.id, label: p.name }, p.suspension!.at, p.suspension!.reason),
    })),
  ].sort((a, b) => a.at - b.at);
  const audit = events.reduce<AuditEntry[]>((log, event) => event.run(log), []);

  const staff: StaffAccount[] = options.demoStaff
    ? [
        { name: 'Rebecca Mukamana', email: 'reviewer@rides.test', role: 'reviewer' as const, days: 40 },
        { name: 'Samuel Ndagijimana', email: 'support@rides.test', role: 'support' as const, days: 28 },
        { name: 'Immaculee Uwase', email: 'finance@rides.test', role: 'finance' as const, days: 14 },
      ].map((entry, index) => ({
        id: `STF-${index + 1}`,
        name: entry.name,
        email: entry.email,
        role: entry.role,
        active: true,
        passwordHash: hashPassword('admin123'),
        createdAt: iso(nowMs - entry.days * DAY * 60_000),
        createdBy: 'Rides Admin',
      }))
    : [];

  return {
    deliveries,
    reviews,
    payments,
    payouts,
    customers: customerList,
    drivers: driverList,
    merchants: merchantList,
    staff,
    audit,
  };
}
