import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { PaymentStatusBadge } from "@/components/badges";
import { RefundForm } from "@/components/refund-form";
import { Card, Detail, PageHeader } from "@/components/ui";
import { requirePermission } from "@/lib/auth";
import { getPayment } from "@/lib/data/api";
import { formatRwf } from "@/lib/money";
import { can } from "@/lib/permissions";
import { methodLabels, paymentKindLabels } from "@/lib/payments";
import { formatDateTime } from "@/lib/time";

export const metadata: Metadata = { title: "Payment" };

export default async function PaymentPage(props: PageProps<"/payments/[id]">) {
  const { id } = await props.params;
  const admin = await requirePermission("payments.view");
  const data = await getPayment(id);
  if (!data) notFound();
  const { payment, delivery, block } = data;

  return (
    <>
      <p className="mb-3 text-sm">
        <Link href="/payments" className="text-muted-foreground hover:text-foreground">← Payments</Link>
      </p>
      <PageHeader
        title={payment.id}
        description={`${paymentKindLabels[payment.kind]} payment of ${formatRwf(payment.amount)}`}
        actions={<PaymentStatusBadge status={payment.status} />}
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card title="Payment">
            <dl className="grid gap-5 sm:grid-cols-2">
              <Detail label="Amount">{formatRwf(payment.amount)}</Detail>
              <Detail label="Type">{paymentKindLabels[payment.kind]}</Detail>
              <Detail label="Method">{methodLabels[payment.method]}</Detail>
              <Detail label="Charged to">{payment.phone}</Detail>
              <Detail label="Started">{formatDateTime(payment.createdAt)}</Detail>
              <Detail label="Completed">{payment.completedAt ? formatDateTime(payment.completedAt) : "Not completed"}</Detail>
              <Detail label="Provider reference">{payment.reference ?? "None yet"}</Detail>
              {payment.failureReason && <Detail label="Why it failed">{payment.failureReason}</Detail>}
            </dl>
          </Card>

          <Card title="Who and what for">
            <dl className="grid gap-5 sm:grid-cols-2">
              <Detail label="Customer">
                <Link href={`/customers/${payment.customerId}`} className="text-link hover:underline">
                  {payment.customerName}
                </Link>
              </Detail>
              <Detail label={delivery ? "Delivery" : "Request"}>
                {delivery ? (
                  <Link href={`/deliveries/${delivery.id}`} className="text-link hover:underline">{delivery.id}</Link>
                ) : (
                  <>
                    {payment.requestId}
                    <span className="block text-xs text-muted-foreground">
                      This request never became a delivery.
                    </span>
                  </>
                )}
              </Detail>
            </dl>
          </Card>
        </div>

        <Card title="Refund">
          {payment.refund && (
            <dl className="mb-5 space-y-3 rounded-xl bg-secondary p-4">
              <Detail label="Refunded by">{payment.refund.by}</Detail>
              <Detail label="When">{formatDateTime(payment.refund.at)}</Detail>
              <Detail label="Reason">{payment.refund.reason}</Detail>
            </dl>
          )}
          {payment.status === "succeeded" ? (
            can(admin.role, "payments.refund") ? (
              block ? (
                <p className="rounded-xl bg-warning-muted px-3 py-2 text-sm">{block}</p>
              ) : (
                <RefundForm id={payment.id} amount={formatRwf(payment.amount)} />
              )
            ) : (
              <p className="text-sm text-muted-foreground">Your role can view payments but not refund them.</p>
            )
          ) : (
            <p className="text-sm text-muted-foreground">
              {payment.status === "refunded"
                ? "This payment has been refunded in full."
                : payment.status === "pending"
                  ? "Waiting for the customer to approve. Nothing to refund yet."
                  : "This payment never went through, so there is nothing to refund."}
            </p>
          )}
        </Card>
      </div>
    </>
  );
}
