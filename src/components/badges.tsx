import type { ReactNode } from "react";

import { tripStatusLabels } from "@/lib/deliveries";
import { paymentStatusLabels } from "@/lib/payments";
import { reviewKindLabels, reviewStatusLabels } from "@/lib/reviews";
import type { PaymentStatus, PayoutStatus, ReviewKind, ReviewStatus, TripStatus } from "@/lib/types";

type Tone = "neutral" | "success" | "warning" | "danger" | "info" | "primary";

const tones: Record<Tone, { background: string; dot: string }> = {
  neutral: { background: "bg-muted ring-1 ring-inset ring-border", dot: "bg-muted-foreground" },
  success: { background: "bg-success-muted", dot: "bg-success" },
  warning: { background: "bg-warning-muted", dot: "bg-warning" },
  danger: { background: "bg-destructive-muted", dot: "bg-destructive" },
  info: { background: "bg-secondary", dot: "bg-primary" },
  primary: { background: "bg-secondary", dot: "bg-primary" },
};

// The text stays the normal dark colour so it is easy to read. The coloured dot
// carries the meaning, and the words carry it too, so colour is never the only cue.
export function Badge({
  tone = "neutral",
  children,
}: {
  tone?: Tone;
  children: ReactNode;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium whitespace-nowrap text-foreground ${tones[tone].background}`}
    >
      <span aria-hidden="true" className={`size-1.5 rounded-full ${tones[tone].dot}`} />
      {children}
    </span>
  );
}

const reviewTone: Record<ReviewStatus, Tone> = {
  pending: "warning",
  approved: "success",
  rejected: "danger",
};

export const ReviewStatusBadge = ({ status }: { status: ReviewStatus }) => (
  <Badge tone={reviewTone[status]}>{reviewStatusLabels[status]}</Badge>
);

export const KindBadge = ({ kind }: { kind: ReviewKind }) => (
  <Badge tone="neutral">{reviewKindLabels[kind]}</Badge>
);

const tripTone: Record<TripStatus, Tone> = {
  booked: "info",
  "on-the-way": "primary",
  "in-transit": "primary",
  delivered: "warning",
  completed: "success",
};

export const TripStatusBadge = ({ status }: { status: TripStatus }) => (
  <Badge tone={tripTone[status]}>{tripStatusLabels[status]}</Badge>
);

export const AccountStatusBadge = ({ status }: { status: "active" | "suspended" }) => (
  <Badge tone={status === "active" ? "success" : "danger"}>
    {status === "active" ? "Active" : "Suspended"}
  </Badge>
);

const paymentTone: Record<PaymentStatus, Tone> = {
  succeeded: "success",
  pending: "warning",
  failed: "danger",
  refunded: "neutral",
};

export const PaymentStatusBadge = ({ status }: { status: PaymentStatus }) => (
  <Badge tone={paymentTone[status]}>{paymentStatusLabels[status]}</Badge>
);

const payoutTone: Record<PayoutStatus, Tone> = {
  pending: "warning",
  paid: "success",
  cancelled: "neutral",
};
const payoutLabels: Record<PayoutStatus, string> = {
  pending: "Waiting to be paid",
  paid: "Paid",
  cancelled: "Cancelled",
};

export const PayoutStatusBadge = ({ status }: { status: PayoutStatus }) => (
  <Badge tone={payoutTone[status]}>{payoutLabels[status]}</Badge>
);
