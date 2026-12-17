import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { AccountStatusForm } from "@/components/account-status-form";
import { AccountStatusBadge, TripStatusBadge } from "@/components/badges";
import { Card, Detail, PageHeader, Stars } from "@/components/ui";
import { requirePermission } from "@/lib/auth";
import { getDriver } from "@/lib/data/api";
import { breakdownOf, lastEventAt } from "@/lib/deliveries";
import { formatRwf } from "@/lib/money";
import { can } from "@/lib/permissions";
import { suspensionBlock } from "@/lib/people";
import { formatDate, formatDateTime } from "@/lib/time";

export const metadata: Metadata = { title: "Driver" };

export default async function DriverPage(props: PageProps<"/drivers/[id]">) {
  const { id } = await props.params;
  const admin = await requirePermission("people.view");
  const data = await getDriver(id);
  if (!data) notFound();
  const { driver, stats, deliveries } = data;
  const block = suspensionBlock(driver.id, deliveries);

  return (
    <>
      <p className="mb-3 text-sm">
        <Link href="/drivers" className="text-muted-foreground hover:text-foreground">← Drivers</Link>
      </p>
      <PageHeader title={driver.name} actions={<AccountStatusBadge status={driver.status} />} />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card title="Profile">
            <dl className="grid gap-5 sm:grid-cols-2">
              <Detail label="Phone">
                <a href={`tel:${driver.phone}`} className="text-link hover:underline">{driver.phone}</a>
              </Detail>
              <Detail label="Vehicle">{driver.vehicle}</Detail>
              <Detail label="Number plate">{driver.plate}</Detail>
              <Detail label="Availability">
                {driver.status === "suspended" ? "Suspended" : driver.online ? "Online" : "Offline"}
              </Detail>
              <Detail label="Joined">{formatDate(driver.joinedAt)}</Detail>
              <Detail label="Reference">{driver.id}</Detail>
            </dl>
          </Card>

          <Card title="Performance">
            <dl className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              <Detail label="Completed">{stats.completed}</Detail>
              <Detail label="In progress">{stats.active}</Detail>
              <Detail label="Earned (fare and tips)">{formatRwf(stats.earnings)}</Detail>
              <Detail label="Rating">
                {stats.averageRating !== undefined ? (
                  <>
                    <Stars value={Math.round(stats.averageRating)} />{" "}
                    <span className="text-muted-foreground">
                      {stats.averageRating.toFixed(1)} ({stats.ratingCount})
                    </span>
                  </>
                ) : (
                  "No ratings yet"
                )}
              </Detail>
            </dl>
          </Card>

          <Card title="Deliveries">
            {deliveries.length === 0 ? (
              <p className="text-sm text-muted-foreground">No deliveries yet.</p>
            ) : (
              <ul className="divide-y divide-border">
                {deliveries.map((d) => (
                  <li key={d.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <div>
                      <Link href={`/deliveries/${d.id}`} className="text-sm font-medium text-link hover:underline">{d.id}</Link>
                      <p className="text-xs text-muted-foreground">
                        {d.pickup} to {d.destination} · {formatDateTime(lastEventAt(d))}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 text-sm">
                      {formatRwf(breakdownOf(d).total)}
                      <TripStatusBadge status={d.status} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <Card title="Account">
          {driver.suspension && (
            <dl className="mb-5 space-y-3 rounded-xl bg-destructive-muted p-4">
              <Detail label="Suspended by">{driver.suspension.by}</Detail>
              <Detail label="When">{formatDateTime(driver.suspension.at)}</Detail>
              <Detail label="Reason">{driver.suspension.reason}</Detail>
            </dl>
          )}
          {can(admin.role, "people.suspend") ? (
            <AccountStatusForm
              kind="driver"
              id={driver.id}
              name={driver.name}
              suspended={driver.status === "suspended"}
              blockedReason={block}
            />
          ) : (
            <p className="text-sm text-muted-foreground">Your role can view accounts but not suspend them.</p>
          )}
        </Card>
      </div>
    </>
  );
}
