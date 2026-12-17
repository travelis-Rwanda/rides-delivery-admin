import type { Metadata } from "next";
import Link from "next/link";

import { AccountStatusBadge } from "@/components/badges";
import { PeopleFilters } from "@/components/people-filters";
import { EmptyState, PageHeader } from "@/components/ui";
import { listCustomers } from "@/lib/data/api";
import { formatRwf } from "@/lib/money";
import { parsePeopleFilter } from "@/lib/people";
import { formatDate } from "@/lib/time";

export const metadata: Metadata = { title: "Customers" };

export default async function CustomersPage(props: PageProps<"/customers">) {
  const filter = parsePeopleFilter(await props.searchParams);
  const rows = await listCustomers(filter);

  return (
    <>
      <PageHeader
        title="Customers"
        description="Everyone who orders deliveries. Suspended accounts are listed first."
      />
      <PeopleFilters action="/customers" status={filter.status} q={filter.q} placeholder="Search name, phone, email or id" />

      {rows.length === 0 ? (
        <EmptyState title="No customers match" description="Try a different filter or search." />
      ) : (
        <div className="overflow-x-auto rounded-[20px] bg-card">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">Customers</caption>
            <thead className="border-b border-border text-xs text-muted-foreground uppercase">
              <tr>
                <th scope="col" className="px-4 py-3 font-medium">Customer</th>
                <th scope="col" className="px-4 py-3 font-medium">Joined</th>
                <th scope="col" className="px-4 py-3 text-right font-medium">Deliveries</th>
                <th scope="col" className="px-4 py-3 text-right font-medium">Spent</th>
                <th scope="col" className="px-4 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map(({ customer, stats }) => (
                <tr key={customer.id}>
                  <td className="px-4 py-3">
                    <Link href={`/customers/${customer.id}`} className="font-medium text-link hover:underline">
                      {customer.name}
                    </Link>
                    <span className="block text-xs text-muted-foreground">{customer.phone}</span>
                  </td>
                  <td className="px-4 py-3">{formatDate(customer.joinedAt)}</td>
                  <td className="px-4 py-3 text-right">{stats.deliveries}</td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">{formatRwf(stats.spent)}</td>
                  <td className="px-4 py-3"><AccountStatusBadge status={customer.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
