import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { AccountStatusForm } from "@/components/account-status-form";
import { AccountStatusBadge, Badge } from "@/components/badges";
import { Card, Detail, PageHeader } from "@/components/ui";
import { requirePermission } from "@/lib/auth";
import { getMerchant } from "@/lib/data/api";
import { can } from "@/lib/permissions";
import { formatDate, formatDateTime } from "@/lib/time";

export const metadata: Metadata = { title: "Shop or restaurant" };

export default async function MerchantPage(props: PageProps<"/merchants/[id]">) {
  const { id } = await props.params;
  const admin = await requirePermission("people.view");
  const merchant = await getMerchant(id);
  if (!merchant) notFound();

  return (
    <>
      <p className="mb-3 text-sm">
        <Link href="/merchants" className="text-muted-foreground hover:text-foreground">← Shops & restaurants</Link>
      </p>
      <PageHeader
        title={merchant.name}
        actions={
          <div className="flex gap-2">
            <Badge>{merchant.kind === "shop" ? "Shop" : "Restaurant"}</Badge>
            <AccountStatusBadge status={merchant.status} />
          </div>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card title="Business">
            <dl className="grid gap-5 sm:grid-cols-2">
              <Detail label="Owner">{merchant.owner}</Detail>
              <Detail label="Phone">
                <a href={`tel:${merchant.phone}`} className="text-link hover:underline">{merchant.phone}</a>
              </Detail>
              <Detail label="Category">{merchant.category}</Detail>
              <Detail label="Address">{merchant.address}</Detail>
              <Detail label="Joined">{formatDate(merchant.joinedAt)}</Detail>
              <Detail label="Reference">{merchant.id}</Detail>
              {merchant.fromReview && (
                <Detail label="Registration">
                  <Link href={`/reviews/${merchant.fromReview}`} className="text-link hover:underline">
                    {merchant.fromReview}
                  </Link>
                </Detail>
              )}
            </dl>
          </Card>

          <Card title="Activity">
            <dl className="grid gap-5 sm:grid-cols-2">
              <Detail label="Products listed">{merchant.products}</Detail>
              <Detail label="Orders this week">{merchant.ordersThisWeek}</Detail>
            </dl>
            <p className="mt-4 text-xs text-muted-foreground">
              Product and order details arrive with the shop and restaurant orders update.
            </p>
          </Card>
        </div>

        <Card title="Account">
          {merchant.suspension && (
            <dl className="mb-5 space-y-3 rounded-xl bg-destructive-muted p-4">
              <Detail label="Suspended by">{merchant.suspension.by}</Detail>
              <Detail label="When">{formatDateTime(merchant.suspension.at)}</Detail>
              <Detail label="Reason">{merchant.suspension.reason}</Detail>
            </dl>
          )}
          {can(admin.role, "people.suspend") ? (
            <AccountStatusForm
              kind="merchant"
              id={merchant.id}
              name={merchant.name}
              suspended={merchant.status === "suspended"}
            />
          ) : (
            <p className="text-sm text-muted-foreground">Your role can view accounts but not suspend them.</p>
          )}
        </Card>
      </div>
    </>
  );
}
