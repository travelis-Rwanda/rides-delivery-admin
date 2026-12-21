import type { Metadata } from "next";
import Link from "next/link";

import { PaymentStatusBadge } from "@/components/badges";
import { PaymentFilters } from "@/components/payment-filters";
import { Card, EmptyState, PageHeader, StatCard } from "@/components/ui";
import { requirePermission } from "@/lib/auth";
import { listPayments } from "@/lib/data/api";
import { formatRwf } from "@/lib/money";
import { can } from "@/lib/permissions";
import {
  methodLabels,
  paymentKindLabels,
  parsePaymentFilter,
  periodLabels,
} from "@/lib/payments";
import { formatDateTime } from "@/lib/time";

export const metadata: Metadata = { title: "Payments" };

export default async function PaymentsPage(props: PageProps<"/payments">) {
  const params = await props.searchParams;
  const filter = parsePaymentFilter(params);
  const admin = await requirePermission("payments.view");
  const { payments, summary } = await listPayments(filter);

  const query = new URLSearchParams({
    period: filter.period,
    status: filter.status,
    kind: filter.kind,
    ...(filter.q ? { q: filter.q } : {}),
  }).toString();

  const split = summary.split;
  const splitRows: [string, number][] = [
    ["Driver fares", split.driverFares],
    ["Tips", split.tips],
    ["Service fees", split.serviceFees],
    ["Tax", split.tax],
    ["Packaging", split.packaging],
    ...(split.other > 0 ? ([["Other", split.other]] as [string, number][]) : []),
  ];

  return (
    <>
      <PageHeader
        title="Payments"
        description={`Every Mobile Money payment, for deliveries and tips. Showing ${periodLabels[filter.period].toLowerCase()}.`}
        actions={
          can(admin.role, "payments.export") && (
            <a
              href={`/payments/export?${query}`}
              className="rounded-xl bg-secondary px-4 py-2 text-sm font-medium text-link hover:opacity-80"
            >
              Download CSV
            </a>
          )
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Collected" value={formatRwf(summary.collected)} hint="Successful payments, refunds not included" href={`/payments?${new URLSearchParams({ ...Object.fromEntries(new URLSearchParams(query)), status: "succeeded" })}`} />
        <StatCard label="Refunded" value={formatRwf(summary.refunded)} href={`/payments?${new URLSearchParams({ ...Object.fromEntries(new URLSearchParams(query)), status: "refunded" })}`} />
        <StatCard label="Failed" value={summary.failed} hint="Payments that did not go through" href={`/payments?${new URLSearchParams({ ...Object.fromEntries(new URLSearchParams(query)), status: "failed" })}`} />
        <StatCard label="Waiting" value={summary.pending} hint="The customer has not approved yet" href={`/payments?${new URLSearchParams({ ...Object.fromEntries(new URLSearchParams(query)), status: "pending" })}`} />
      </div>

      <Card title="Where the collected money goes" className="mt-6">
        <dl className="grid gap-x-8 gap-y-2 text-sm sm:grid-cols-2 lg:grid-cols-3">
          {splitRows.map(([label, amount]) => (
            <div key={label} className="flex justify-between gap-4 border-b border-border py-2">
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="whitespace-nowrap">{formatRwf(amount)}</dd>
            </div>
          ))}
          <div className="flex justify-between gap-4 py-2 font-bold">
            <dt>Total collected</dt>
            <dd className="whitespace-nowrap">{formatRwf(summary.collected)}</dd>
          </div>
        </dl>
      </Card>

      <div className="mt-6">
        <PaymentFilters period={filter.period} status={filter.status} kind={filter.kind} q={filter.q} />
        {payments.length === 0 ? (
          <EmptyState title="No payments match" description="Try a different period, status or search." />
        ) : (
          <div className="overflow-x-auto rounded-[20px] bg-card">
            <table className="w-full text-left text-sm">
              <caption className="sr-only">Payments</caption>
              <thead className="border-b border-border text-xs text-muted-foreground uppercase">
                <tr>
                  <th scope="col" className="px-4 py-3 font-medium">Payment</th>
                  <th scope="col" className="px-4 py-3 font-medium">Customer</th>
                  <th scope="col" className="px-4 py-3 font-medium">For</th>
                  <th scope="col" className="px-4 py-3 font-medium">Method</th>
                  <th scope="col" className="px-4 py-3 text-right font-medium">Amount</th>
                  <th scope="col" className="px-4 py-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {payments.map((p) => (
                  <tr key={p.id}>
                    <td className="px-4 py-3">
                      <Link href={`/payments/${p.id}`} className="font-medium text-link hover:underline">{p.id}</Link>
                      <span className="block text-xs text-muted-foreground">{formatDateTime(p.createdAt)}</span>
                    </td>
                    <td className="px-4 py-3">
                      {p.customerName}
                      <span className="block text-xs text-muted-foreground">{p.phone}</span>
                    </td>
                    <td className="px-4 py-3">
                      {paymentKindLabels[p.kind]}
                      <span className="block text-xs text-muted-foreground">{p.requestId}</span>
                    </td>
                    <td className="px-4 py-3">{methodLabels[p.method]}</td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">{formatRwf(p.amount)}</td>
                    <td className="px-4 py-3"><PaymentStatusBadge status={p.status} /></td>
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
