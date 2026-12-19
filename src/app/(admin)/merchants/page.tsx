import type { Metadata } from "next";
import Link from "next/link";

import { AccountStatusBadge, Badge } from "@/components/badges";
import { PeopleFilters } from "@/components/people-filters";
import { EmptyState, PageHeader } from "@/components/ui";
import { listMerchants } from "@/lib/data/api";
import { parsePeopleFilter } from "@/lib/people";
import { formatDate } from "@/lib/time";

export const metadata: Metadata = { title: "Shops & restaurants" };

export default async function MerchantsPage(props: PageProps<"/merchants">) {
  const params = await props.searchParams;
  const filter = parsePeopleFilter(params);
  const rawKind = Array.isArray(params.kind) ? params.kind[0] : params.kind;
  const kind = rawKind === "shop" || rawKind === "restaurant" ? rawKind : undefined;
  const merchants = await listMerchants(filter, kind);

  return (
    <>
      <PageHeader
        title="Shops & restaurants"
        description="Approved shops and restaurants. New ones appear here once their registration is approved."
      />
      <PeopleFilters
        action="/merchants"
        status={filter.status}
        q={filter.q}
        kind={kind ?? "all"}
        placeholder="Search name, owner, category or address"
      />

      {merchants.length === 0 ? (
        <EmptyState title="No shops or restaurants match" description="Try a different filter or search." />
      ) : (
        <div className="overflow-x-auto rounded-[20px] bg-card">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">Shops and restaurants</caption>
            <thead className="border-b border-border text-xs text-muted-foreground uppercase">
              <tr>
                <th scope="col" className="px-4 py-3 font-medium">Name</th>
                <th scope="col" className="px-4 py-3 font-medium">Type</th>
                <th scope="col" className="px-4 py-3 text-right font-medium">Products</th>
                <th scope="col" className="px-4 py-3 text-right font-medium">Orders this week</th>
                <th scope="col" className="px-4 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {merchants.map((m) => (
                <tr key={m.id}>
                  <td className="px-4 py-3">
                    <Link href={`/merchants/${m.id}`} className="font-medium text-link hover:underline">{m.name}</Link>
                    <span className="block text-xs text-muted-foreground">
                      {m.owner} · Joined {formatDate(m.joinedAt)}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <Badge>{m.kind === "shop" ? "Shop" : "Restaurant"}</Badge>
                    <span className="mt-1 block text-xs text-muted-foreground">{m.category}</span>
                  </td>
                  <td className="px-4 py-3 text-right">{m.products}</td>
                  <td className="px-4 py-3 text-right">{m.ordersThisWeek}</td>
                  <td className="px-4 py-3"><AccountStatusBadge status={m.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
