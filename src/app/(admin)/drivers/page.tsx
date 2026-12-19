import type { Metadata } from "next";
import Link from "next/link";

import { AccountStatusBadge } from "@/components/badges";
import { PeopleFilters } from "@/components/people-filters";
import { EmptyState, PageHeader, Stars } from "@/components/ui";
import { listDrivers } from "@/lib/data/api";
import { formatRwf } from "@/lib/money";
import { parsePeopleFilter } from "@/lib/people";
import { formatDate } from "@/lib/time";

export const metadata: Metadata = { title: "Drivers" };

export default async function DriversPage(props: PageProps<"/drivers">) {
  const filter = parsePeopleFilter(await props.searchParams);
  const rows = await listDrivers(filter);

  return (
    <>
      <PageHeader
        title="Drivers"
        description="Everyone who delivers. Suspended accounts are listed first."
      />
      <PeopleFilters action="/drivers" status={filter.status} q={filter.q} placeholder="Search name, phone, plate or vehicle" />

      {rows.length === 0 ? (
        <EmptyState title="No drivers match" description="Try a different filter or search." />
      ) : (
        <div className="overflow-x-auto rounded-[20px] bg-card">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">Drivers</caption>
            <thead className="border-b border-border text-xs text-muted-foreground uppercase">
              <tr>
                <th scope="col" className="px-4 py-3 font-medium">Driver</th>
                <th scope="col" className="px-4 py-3 font-medium">Vehicle</th>
                <th scope="col" className="px-4 py-3 font-medium">Rating</th>
                <th scope="col" className="px-4 py-3 text-right font-medium">Completed</th>
                <th scope="col" className="px-4 py-3 text-right font-medium">Earned</th>
                <th scope="col" className="px-4 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map(({ driver, stats }) => (
                <tr key={driver.id}>
                  <td className="px-4 py-3">
                    <Link href={`/drivers/${driver.id}`} className="font-medium text-link hover:underline">
                      {driver.name}
                    </Link>
                    <span className="block text-xs text-muted-foreground">
                      {driver.phone} · Joined {formatDate(driver.joinedAt)}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    {driver.vehicle}
                    <span className="block text-xs text-muted-foreground">{driver.plate}</span>
                  </td>
                  <td className="px-4 py-3">
                    {stats.averageRating !== undefined ? (
                      <>
                        <Stars value={Math.round(stats.averageRating)} />
                        <span className="ml-1 text-xs text-muted-foreground">
                          {stats.averageRating.toFixed(1)} ({stats.ratingCount})
                        </span>
                      </>
                    ) : (
                      <span className="text-muted-foreground">No ratings</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">{stats.completed}</td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">{formatRwf(stats.earnings)}</td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <AccountStatusBadge status={driver.status} />
                      {driver.status === "active" && (
                        <span className="text-xs text-muted-foreground">
                          {driver.online ? "Online" : "Offline"}
                        </span>
                      )}
                    </div>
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
