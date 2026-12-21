import type { Metadata } from "next";
import Link from "next/link";

import { KindBadge, TripStatusBadge } from "@/components/badges";
import { Card, EmptyState, PageHeader, StatCard } from "@/components/ui";
import { getDashboard } from "@/lib/data/api";
import { tripStatusLabels } from "@/lib/deliveries";
import { formatRwf } from "@/lib/money";
import { timeAgo } from "@/lib/time";
import type { TripStatus } from "@/lib/types";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const {
    stats, nowMs, waiting, failedPayments, inProgress, seesReviews, seesDeliveries, seesPayments,
  } = await getDashboard();

  const pending = stats.pendingReviews;
  const active = stats.activeDeliveries;
  const activeHint = (Object.keys(active.byStatus) as TripStatus[])
    .filter((status) => active.byStatus[status] > 0)
    .map((status) => `${active.byStatus[status]} ${tripStatusLabels[status].toLowerCase()}`)
    .join(" · ");

  return (
    <>
      <PageHeader
        title="Dashboard"
        description="What needs attention right now."
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {seesReviews && <StatCard
          label="Registrations waiting"
          value={pending.total}
          hint={`${pending.shop} shops · ${pending.restaurant} restaurants · ${pending.driver} drivers`}
          href="/reviews"
        />}
        {seesDeliveries && <StatCard
          label="Deliveries in progress"
          value={active.total}
          hint={activeHint || "Nothing on the move"}
          href="/deliveries"
        />}
        {seesDeliveries && <StatCard
          label="Completed today"
          value={stats.completedToday}
          href="/deliveries?status=completed"
        />}
        {seesPayments && <StatCard
          label="Paid by customers today"
          value={formatRwf(stats.paidToday)}
          hint={
            stats.failedPayments > 0
              ? `${stats.failedPayments} failed payments this week`
              : "No failed payments this week"
          }
          href="/payments"
        />}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        {seesReviews && <Card
          title="Waiting longest for review"
          action={
            <Link href="/reviews" className="text-sm font-medium text-link hover:underline">
              See all
            </Link>
          }
        >
          {waiting.length === 0 ? (
            <EmptyState title="All caught up" description="No registrations are waiting." />
          ) : (
            <ul className="divide-y divide-border">
              {waiting.map((review) => (
                <li key={review.id}>
                  <Link
                    href={`/reviews/${review.id}`}
                    className="flex items-center justify-between gap-3 py-3 hover:text-link"
                  >
                    <span>
                      <span className="block text-sm font-medium">{review.name}</span>
                      <span className="block text-xs text-muted-foreground">
                        Applied {timeAgo(review.submittedAt, nowMs)}
                      </span>
                    </span>
                    <KindBadge kind={review.kind} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>}

        {seesPayments && <Card title="Failed payments" action={<Link href="/payments?status=failed&period=all" className="text-sm font-medium text-link hover:underline">See all</Link>}>
          {failedPayments.length === 0 ? (
            <EmptyState title="No failed payments" />
          ) : (
            <ul className="divide-y divide-border">
              {failedPayments.map((payment) => (
                <li key={payment.id} className="py-3">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-sm font-medium">{payment.customerName}</span>
                    <span className="text-sm">{formatRwf(payment.amount)}</span>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {payment.failureReason} · {timeAgo(payment.createdAt, nowMs)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Card>}
      </div>

      {seesDeliveries && <Card
        className="mt-6"
        title="Deliveries in progress"
        action={
          <Link href="/deliveries" className="text-sm font-medium text-link hover:underline">
            See all
          </Link>
        }
      >
        {inProgress.length === 0 ? (
          <EmptyState title="Nothing on the move" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-xs text-muted-foreground uppercase">
                <tr>
                  <th scope="col" className="pb-2 font-medium">Delivery</th>
                  <th scope="col" className="pb-2 font-medium">Route</th>
                  <th scope="col" className="pb-2 font-medium">Driver</th>
                  <th scope="col" className="pb-2 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {inProgress.map((delivery) => (
                  <tr key={delivery.id}>
                    <td className="py-3 pr-4">
                      <Link href={`/deliveries/${delivery.id}`} className="font-medium text-link hover:underline">
                        {delivery.id}
                      </Link>
                    </td>
                    <td className="py-3 pr-4">
                      {delivery.pickup} → {delivery.destination}
                    </td>
                    <td className="py-3 pr-4">{delivery.driver.name}</td>
                    <td className="py-3">
                      <TripStatusBadge status={delivery.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>}
    </>
  );
}
