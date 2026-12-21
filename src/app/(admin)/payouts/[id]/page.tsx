import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { PayoutStatusBadge } from "@/components/badges";
import { PayoutActions } from "@/components/payout-forms";
import { Card, Detail, PageHeader } from "@/components/ui";
import { requirePermission } from "@/lib/auth";
import { getPayout } from "@/lib/data/api";
import { formatRwf } from "@/lib/money";
import { can } from "@/lib/permissions";
import { paymentKindLabels } from "@/lib/payments";
import { formatDateTime } from "@/lib/time";

export const metadata: Metadata = { title: "Payout" };

export default async function PayoutPage(props: PageProps<"/payouts/[id]">) {
  const { id } = await props.params;
  const admin = await requirePermission("payouts.view");
  const payout = await getPayout(id);
  if (!payout) notFound();

  return (
    <>
      <p className="mb-3 text-sm">
        <Link href="/payouts" className="text-muted-foreground hover:text-foreground">← Payouts</Link>
      </p>
      <PageHeader
        title={payout.id}
        description={`${formatRwf(payout.amount)} for ${payout.driverName}`}
        actions={<PayoutStatusBadge status={payout.status} />}
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card title="Payout">
            <dl className="grid gap-5 sm:grid-cols-2">
              <Detail label="Driver">
                <Link href={`/drivers/${payout.driverId}`} className="text-link hover:underline">{payout.driverName}</Link>
              </Detail>
              <Detail label="Amount">{formatRwf(payout.amount)}</Detail>
              <Detail label="Created">{formatDateTime(payout.createdAt)} by {payout.createdBy}</Detail>
              {payout.status === "paid" && payout.paidAt && (
                <>
                  <Detail label="Paid">{formatDateTime(payout.paidAt)} by {payout.paidBy}</Detail>
                  <Detail label="Transfer reference">{payout.reference}</Detail>
                </>
              )}
              {payout.status === "cancelled" && payout.cancelledAt && (
                <>
                  <Detail label="Cancelled">{formatDateTime(payout.cancelledAt)} by {payout.cancelledBy}</Detail>
                  <Detail label="Reason">{payout.cancelReason}</Detail>
                </>
              )}
            </dl>
          </Card>

          <Card title="What it is made of">
            <ul className="divide-y divide-border">
              {payout.items.map((item) => (
                <li key={`${item.deliveryId}-${item.kind}`} className="flex items-center justify-between gap-3 py-3 text-sm">
                  <span>
                    <Link href={`/deliveries/${item.deliveryId}`} className="font-medium text-link hover:underline">
                      {item.deliveryId}
                    </Link>
                    <span className="ml-2 text-muted-foreground">
                      {item.kind === "delivery" ? "Fare" : paymentKindLabels[item.kind]}
                    </span>
                  </span>
                  <span className="whitespace-nowrap">{formatRwf(item.amount)}</span>
                </li>
              ))}
            </ul>
          </Card>
        </div>

        <Card title="Pay or cancel">
          {payout.status !== "pending" ? (
            <p className="text-sm text-muted-foreground">
              {payout.status === "paid" ? "This payout has been paid." : "This payout was cancelled, and its earnings are owed again."}
            </p>
          ) : can(admin.role, "payouts.manage") ? (
            <PayoutActions id={payout.id} amount={formatRwf(payout.amount)} />
          ) : (
            <p className="text-sm text-muted-foreground">Your role can view payouts but not pay or cancel them.</p>
          )}
        </Card>
      </div>
    </>
  );
}
