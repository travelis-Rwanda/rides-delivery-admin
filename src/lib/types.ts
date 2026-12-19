// Shared shapes for the admin. They mirror the mobile app and the backend
// handover document, so the real API can replace the mock data one for one.

export type ReviewKind = 'shop' | 'restaurant' | 'driver';
export type ReviewStatus = 'pending' | 'approved' | 'rejected';

// A registration waiting for an admin to approve or reject it.
export type Review = {
  id: string;
  kind: ReviewKind;
  name: string; // shop, restaurant or driver name
  applicant: string; // the person who applied
  phone: string;
  category?: string; // shops and restaurants
  vehicle?: string; // drivers
  address: string;
  submittedAt: string; // ISO 8601
  status: ReviewStatus;
  decidedAt?: string;
  decidedBy?: string;
  reason?: string; // required when rejected
};

export type TripStatus =
  | 'booked'
  | 'on-the-way'
  | 'in-transit'
  | 'delivered'
  | 'completed';

export type PackageSize = 'Small' | 'Medium' | 'Large';
export type Vehicle = 'moto' | 'cab' | 'hilux';
export type PaymentMethod = 'mtn_momo' | 'airtel_money';

export type TripEvent = { status: TripStatus; at: string };

// A delivery that has been paid for. Money is whole RWF.
export type Delivery = {
  id: string;
  customer: { id: string; name: string; phone: string };
  driver: { id: string; name: string; phone: string; vehicle: string };
  pickup: string;
  destination: string;
  size: PackageSize;
  vehicle: Vehicle;
  urgent: boolean;
  packaging: boolean;
  driverFare: number; // everything else is derived from this
  paymentMethod: PaymentMethod;
  status: TripStatus;
  history: TripEvent[]; // one entry per status reached, oldest first
  pickupConfirmedAt?: string;
  hasProofPhoto: boolean;
  tip?: number;
  rating?: { stars: number; review: string; at: string };
};

// A payment that did not go through, kept so an admin can follow it up.
export type FailedPayment = {
  id: string;
  requestId: string;
  customer: string;
  amount: number;
  method: PaymentMethod;
  reason: string;
  at: string;
};



// ---- Staff, roles and the audit log ----

export type Role = 'owner' | 'reviewer' | 'support' | 'finance';

export type Permission =
  | 'reviews.view'
  | 'reviews.decide'
  | 'deliveries.view'
  | 'people.view'
  | 'people.suspend'
  | 'staff.manage'
  | 'audit.view';

// Someone who works in the admin. Their role is looked up on every request, so
// changing it, or switching the account off, takes effect straight away.
export type StaffAccount = {
  id: string;
  name: string;
  email: string;
  role: Role;
  active: boolean;
  passwordHash: string;
  createdAt: string;
  createdBy: string;
  lastSignInAt?: string;
};

// The signed-in person, as the pages see them.
export type Admin = { id: string; email: string; name: string; role: Role };

export type AuditAction =
  | 'auth.sign_in'
  | 'auth.sign_out'
  | 'auth.password_change'
  | 'review.approve'
  | 'review.reject'
  | 'person.suspend'
  | 'person.reactivate'
  | 'staff.create'
  | 'staff.change_role'
  | 'staff.deactivate'
  | 'staff.reactivate';

export type AuditTarget =
  | 'session'
  | 'review'
  | 'customer'
  | 'driver'
  | 'merchant'
  | 'staff';

// One line in the record of who did what. Entries are only ever added.
export type AuditEntry = {
  id: string;
  at: string;
  actorId: string;
  actorName: string;
  actorRole: Role;
  action: AuditAction;
  targetType: AuditTarget;
  targetId: string;
  targetLabel: string;
  detail?: string;
};

// ---- People ----

export type AccountStatus = 'active' | 'suspended';
export type Suspension = { at: string; by: string; reason: string };

type Account = {
  id: string;
  name: string;
  phone: string;
  joinedAt: string;
  status: AccountStatus;
  suspension?: Suspension;
};

export type Customer = Account & { email?: string };

export type DriverAccount = Account & {
  vehicle: string;
  vehicleKind: Vehicle;
  plate: string;
  online: boolean;
};

export type MerchantKind = 'shop' | 'restaurant';

export type Merchant = Account & {
  kind: MerchantKind;
  owner: string;
  category: string;
  address: string;
  products: number;
  ordersThisWeek: number;
  fromReview?: string; // the registration this account came from
};
