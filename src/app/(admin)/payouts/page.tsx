import type { Metadata } from "next";
import Link from "next/link";

import { PayoutStatusBadge } from "@/components/badges";
import { CreatePayoutButton } from "@/components/payout-forms";
import { Card, EmptyState, PageHeader, StatCard } from "@/components/ui";
import { requirePermission } from "@/lib/auth";
import { listPayouts } from "@/lib/data/api";
import { formatRwf } from "@/lib/money";
import { can } from "@/lib/permissions";
import { formatDateTime } from "@/lib/time";

export const metadata: Metadata = { title: "Payouts" };

export default async function PayoutsPage() {
  const admin = await requirePermission("payouts.view");
  const { owed, payouts, summary } = await listPayouts();
  const canManage = can(admin.role, "payouts.manage");

  return (
    <>
      <PageHeader
        title="Payouts"
        description="What drivers have earned and what has been sent to them. A driver earns their fare plus tips, once the customer's payment stands."
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Owed to drivers" value={formatRwf(summary.owed)} hint="Earned, not yet in a payout" href="/payouts" />
        <StatCard label="Waiting to be paid" value={formatRwf(summary.pending)} hint="In a payout that has not been paid" href="/payouts" />
        <StatCard label="Paid in the last 30 days" value={formatRwf(summary.paid)} href="/payouts" />
      </div>

      <Card title="Owed to drivers" className="mt-6">
        {owed.length === 0 ? (
          <EmptyState title="Nobody is owed anything" description="Every earning is already in a payout." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <caption className="sr-only">Drivers who are owed money</caption>
              <thead className="text-xs text-muted-foreground uppercase">
                <tr>
                  <th scope="col" className="pb-2 font-medium">Driver</th>
                  <th scope="col" className="pb-2 text-right font-medium">Earnings</th>
                  <th scope="col" className="pb-2 text-right font-medium">Owed</th>
                  {canManage && <th scope="col" className="pb-2 text-right font-medium">Payout</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {owed.map((row) => (
                  <tr key={row.driverId}>
                    <td className="py-3">
                      <Link href={`/drivers/${row.driverId}`} className="font-medium text-link hover:underline">
                        {row.driverName}
                      </Link>
                    </td>
                    <td className="py-3 text-right text-muted-foreground">{row.lines.length}</td>
                    <td className="py-3 text-right whitespace-nowrap font-medium">{formatRwf(row.amount)}</td>
                    {canManage && (
                      <td className="py-3 text-right">
                        <CreatePayoutButton driverId={row.driverId} driverName={row.driverName} />
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <div className="mt-6">
        <h2 className="mb-3 text-xs font-medium tracking-wider text-muted-foreground uppercase">Payouts</h2>
        {payouts.length === 0 ? (
          <EmptyState title="No payouts yet" />
        ) : (
          <div className="overflow-x-auto rounded-[20px] bg-card">
            <table className="w-full text-left text-sm">
              <caption className="sr-only">Payouts</caption>
              <thead className="border-b border-border text-xs text-muted-foreground uppercase">
                <tr>
                  <th scope="col" className="px-4 py-3 font-medium">Payout</th>
                  <th scope="col" className="px-4 py-3 font-medium">Driver</th>
                  <th scope="col" className="px-4 py-3 text-right font-medium">Amount</th>
                  <th scope="col" className="px-4 py-3 font-medium">Status</th>
                  <th scope="col" className="px-4 py-3 font-medium">Reference</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {payouts.map((payout) => (
                  <tr key={payout.id}>
                    <td className="px-4 py-3">
                      <Link href={`/payouts/${payout.id}`} className="font-medium text-link hover:underline">{payout.id}</Link>
                      <span className="block text-xs text-muted-foreground">
                        Created {formatDateTime(payout.createdAt)}
                      </span>
                    </td>
                    <td className="px-4 py-3">{payout.driverName}</td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">{formatRwf(payout.amount)}</td>
                    <td className="px-4 py-3"><PayoutStatusBadge status={payout.status} /></td>
                    <td className="px-4 py-3">{payout.reference ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
