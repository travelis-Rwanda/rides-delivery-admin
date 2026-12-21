import type { Metadata } from "next";
import Form from "next/form";

import { StatusSelect } from "@/components/status-select";
import { EmptyState, PageHeader } from "@/components/ui";
import { auditActionLabels, auditGroups, parseAuditFilter, type AuditGroup } from "@/lib/audit";
import { listAudit } from "@/lib/data/api";
import { roleLabels } from "@/lib/permissions";
import { formatDateTime, timeAgo } from "@/lib/time";

export const metadata: Metadata = { title: "Audit log" };

const targetLabels = {
  session: "Account",
  review: "Registration",
  customer: "Customer",
  driver: "Driver",
  merchant: "Shop or restaurant",
  staff: "Staff",
  payment: "Payment",
  payout: "Payout",
} as const;

export default async function AuditPage(props: PageProps<"/audit">) {
  const filter = parseAuditFilter(await props.searchParams);
  const { entries, nowMs } = await listAudit(filter);

  return (
    <>
      <PageHeader
        title="Audit log"
        description="Who did what, and when. Entries are only ever added, never changed or removed."
      />

      <Form action="/audit" role="search" className="mb-6 flex flex-wrap items-center gap-3">
        <StatusSelect
          name="group"
          label="Show"
          defaultValue={filter.group}
          groups={[
            {
              options: (Object.keys(auditGroups) as AuditGroup[]).map((key) => ({
                value: key,
                label: auditGroups[key].label,
              })),
            },
          ]}
        />
        <label htmlFor="q" className="sr-only">Search</label>
        <input
          id="q"
          name="q"
          type="search"
          defaultValue={filter.q}
          placeholder="Search person, account or reason"
          maxLength={80}
          className="w-80 max-w-full rounded-xl border border-border bg-card px-3 py-2 text-sm"
        />
        <button
          type="submit"
          className="rounded-xl bg-secondary px-4 py-2 text-sm font-medium text-link hover:opacity-80"
        >
          Search
        </button>
      </Form>

      {entries.length === 0 ? (
        <EmptyState title="Nothing matches" description="Try a different filter or search." />
      ) : (
        <div className="overflow-x-auto rounded-[20px] bg-card">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">Audit log</caption>
            <thead className="border-b border-border text-xs text-muted-foreground uppercase">
              <tr>
                <th scope="col" className="px-4 py-3 font-medium">When</th>
                <th scope="col" className="px-4 py-3 font-medium">Who</th>
                <th scope="col" className="px-4 py-3 font-medium">What</th>
                <th scope="col" className="px-4 py-3 font-medium">About</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {entries.map((entry) => (
                <tr key={entry.id} className="align-top">
                  <td className="px-4 py-3 whitespace-nowrap">
                    {formatDateTime(entry.at)}
                    <span className="block text-xs text-muted-foreground">{timeAgo(entry.at, nowMs)}</span>
                  </td>
                  <td className="px-4 py-3">
                    {entry.actorName}
                    <span className="block text-xs text-muted-foreground">{roleLabels[entry.actorRole]}</span>
                  </td>
                  <td className="px-4 py-3">{auditActionLabels[entry.action]}</td>
                  <td className="px-4 py-3">
                    {entry.targetLabel}
                    <span className="block text-xs text-muted-foreground">
                      {targetLabels[entry.targetType]} · {entry.targetId}
                    </span>
                    {entry.detail && <span className="mt-1 block text-xs">“{entry.detail}”</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
