import type { Metadata } from "next";
import Link from "next/link";

import { TripStatusBadge } from "@/components/badges";
import { DeliveryFilters } from "@/components/delivery-filters";
import { EmptyState, PageHeader } from "@/components/ui";
import { listDeliveries } from "@/lib/data/api";
import { breakdownOf, lastEventAt } from "@/lib/deliveries";
import { parseDeliveryFilter } from "@/lib/filters";
import { formatRwf } from "@/lib/money";
import { timeAgo } from "@/lib/time";

export const metadata: Metadata = { title: "Deliveries" };

export default async function DeliveriesPage(props: PageProps<"/deliveries">) {
  const filter = parseDeliveryFilter(await props.searchParams);
  const { deliveries, nowMs } = await listDeliveries(filter);

  return (
    <>
      <PageHeader
        title="Deliveries"
        description="Every delivery that has been paid for, from booking to completion."
      />

      <DeliveryFilters status={filter.status} q={filter.q} />

      {deliveries.length === 0 ? (
        <EmptyState title="No deliveries match" description="Try a different filter or search." />
      ) : (
        <div className="overflow-x-auto rounded-[20px] bg-card">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">Deliveries</caption>
            <thead className="border-b border-border text-xs text-muted-foreground uppercase">
              <tr>
                <th scope="col" className="px-4 py-3 font-medium">Delivery</th>
                <th scope="col" className="px-4 py-3 font-medium">Route</th>
                <th scope="col" className="px-4 py-3 font-medium">Customer</th>
                <th scope="col" className="px-4 py-3 font-medium">Driver</th>
                <th scope="col" className="px-4 py-3 font-medium">Status</th>
                <th scope="col" className="px-4 py-3 text-right font-medium">Paid</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {deliveries.map((delivery) => (
                <tr key={delivery.id}>
                  <td className="px-4 py-3">
                    <Link href={`/deliveries/${delivery.id}`} className="font-medium text-link hover:underline">
                      {delivery.id}
                    </Link>
                    <span className="block text-xs text-muted-foreground">
                      Updated {timeAgo(lastEventAt(delivery), nowMs)}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    {delivery.pickup}
                    <span className="block text-xs text-muted-foreground">to {delivery.destination}</span>
                  </td>
                  <td className="px-4 py-3">{delivery.customer.name}</td>
                  <td className="px-4 py-3">{delivery.driver.name}</td>
                  <td className="px-4 py-3"><TripStatusBadge status={delivery.status} /></td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    {formatRwf(breakdownOf(delivery).total)}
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
