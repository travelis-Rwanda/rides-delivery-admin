import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { AccountStatusForm } from "@/components/account-status-form";
import { AccountStatusBadge, TripStatusBadge } from "@/components/badges";
import { Card, Detail, PageHeader } from "@/components/ui";
import { requirePermission } from "@/lib/auth";
import { getCustomer } from "@/lib/data/api";
import { breakdownOf, lastEventAt } from "@/lib/deliveries";
import { formatRwf } from "@/lib/money";
import { can } from "@/lib/permissions";
import { formatDate, formatDateTime } from "@/lib/time";

export const metadata: Metadata = { title: "Customer" };

export default async function CustomerPage(props: PageProps<"/customers/[id]">) {
  const { id } = await props.params;
  const admin = await requirePermission("people.view");
  const data = await getCustomer(id);
  if (!data) notFound();
  const { customer, stats, deliveries } = data;

  return (
    <>
      <p className="mb-3 text-sm">
        <Link href="/customers" className="text-muted-foreground hover:text-foreground">← Customers</Link>
      </p>
      <PageHeader title={customer.name} actions={<AccountStatusBadge status={customer.status} />} />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card title="Profile">
            <dl className="grid gap-5 sm:grid-cols-2">
              <Detail label="Phone">
                <a href={`tel:${customer.phone}`} className="text-link hover:underline">{customer.phone}</a>
              </Detail>
              <Detail label="Email">{customer.email ?? "Not given"}</Detail>
              <Detail label="Joined">{formatDate(customer.joinedAt)}</Detail>
              <Detail label="Reference">{customer.id}</Detail>
            </dl>
          </Card>

          <Card title="Activity">
            <dl className="grid gap-5 sm:grid-cols-3">
              <Detail label="Deliveries">{stats.deliveries}</Detail>
              <Detail label="Completed">{stats.completed}</Detail>
              <Detail label="Total spent">{formatRwf(stats.spent)}</Detail>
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
          {customer.suspension && (
            <dl className="mb-5 space-y-3 rounded-xl bg-destructive-muted p-4">
              <Detail label="Suspended by">{customer.suspension.by}</Detail>
              <Detail label="When">{formatDateTime(customer.suspension.at)}</Detail>
              <Detail label="Reason">{customer.suspension.reason}</Detail>
            </dl>
          )}
          {can(admin.role, "people.suspend") ? (
            <AccountStatusForm
              kind="customer"
              id={customer.id}
              name={customer.name}
              suspended={customer.status === "suspended"}
            />
          ) : (
            <p className="text-sm text-muted-foreground">Your role can view accounts but not suspend them.</p>
          )}
        </Card>
      </div>
    </>
  );
}
