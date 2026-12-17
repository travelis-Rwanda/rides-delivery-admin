import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { TripStatusBadge } from "@/components/badges";
import { Timeline } from "@/components/timeline";
import { Card, Detail, PageHeader, Stars } from "@/components/ui";
import { getDelivery } from "@/lib/data/api";
import { breakdownOf, driverEarnings } from "@/lib/deliveries";
import { formatRwf } from "@/lib/money";
import { formatDateTime } from "@/lib/time";
import type { PaymentMethod } from "@/lib/types";

export const metadata: Metadata = { title: "Delivery" };

const methodLabels: Record<PaymentMethod, string> = {
  mtn_momo: "MTN Mobile Money",
  airtel_money: "Airtel Money",
};

function Row({
  label,
  value,
  strong = false,
}: {
  label: string;
  value: string;
  strong?: boolean;
}) {
  return (
    <div className={`flex justify-between gap-4 py-2 ${strong ? "font-medium" : ""}`}>
      <dt className={strong ? "" : "text-muted-foreground"}>{label}</dt>
      <dd className="whitespace-nowrap">{value}</dd>
    </div>
  );
}

export default async function DeliveryPage(props: PageProps<"/deliveries/[id]">) {
  const { id } = await props.params;
  const delivery = await getDelivery(id);
  if (!delivery) notFound();

  const money = breakdownOf(delivery);

  return (
    <>
      <p className="mb-3 text-sm">
        <Link href="/deliveries" className="text-muted-foreground hover:text-foreground">
          ← Deliveries
        </Link>
      </p>
      <PageHeader
        title={delivery.id}
        description={`Booked ${formatDateTime(delivery.history[0].at)}`}
        actions={<TripStatusBadge status={delivery.status} />}
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card title="Progress">
            <Timeline delivery={delivery} />
          </Card>

          <Card title="Route and parcel">
            <dl className="grid gap-5 sm:grid-cols-2">
              <Detail label="Pickup">{delivery.pickup}</Detail>
              <Detail label="Destination">{delivery.destination}</Detail>
              <Detail label="Size">{delivery.size}</Detail>
              <Detail label="Vehicle">{delivery.vehicle}</Detail>
              <Detail label="Urgent">{delivery.urgent ? "Yes" : "No"}</Detail>
              <Detail label="Packaging">{delivery.packaging ? "Yes" : "No"}</Detail>
            </dl>
          </Card>

          <Card title="Proof of delivery">
            {delivery.hasProofPhoto ? (
              <div className="flex h-40 items-center justify-center rounded-lg bg-muted px-4 text-center text-sm text-muted-foreground">
                The driver took a photo at hand-over. In this preview it stays on
                the driver’s phone. Once the backend stores photos, it shows here.
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                The driver adds a photo when the parcel is delivered.
              </p>
            )}
          </Card>

          <Card title="Customer feedback">
            {delivery.rating ? (
              <div className="space-y-2">
                <Stars value={delivery.rating.stars} />
                {delivery.rating.review && (
                  <p className="text-sm">“{delivery.rating.review}”</p>
                )}
                <p className="text-xs text-muted-foreground">
                  {formatDateTime(delivery.rating.at)}
                </p>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                {delivery.status === "completed"
                  ? "The customer has not rated this delivery."
                  : "Ratings open once the customer confirms the delivery."}
              </p>
            )}
          </Card>
        </div>

        <div className="space-y-6">
          <Card title="People">
            <dl className="space-y-5">
              <Detail label="Customer">
                <Link href={`/customers/${delivery.customer.id}`} className="text-link hover:underline">
                  {delivery.customer.name}
                </Link>
                <a href={`tel:${delivery.customer.phone}`} className="block text-link hover:underline">
                  {delivery.customer.phone}
                </a>
              </Detail>
              <Detail label="Driver">
                <Link href={`/drivers/${delivery.driver.id}`} className="text-link hover:underline">
                  {delivery.driver.name}
                </Link>{" "}
                · {delivery.driver.vehicle}
                <a href={`tel:${delivery.driver.phone}`} className="block text-link hover:underline">
                  {delivery.driver.phone}
                </a>
              </Detail>
            </dl>
          </Card>

          <Card title="Money">
            <dl className="divide-y divide-border text-sm">
              <Row label="Driver fare" value={formatRwf(money.driverFare)} />
              <Row label="Service fee" value={formatRwf(money.serviceFee)} />
              <Row label="Tax on fees" value={formatRwf(money.tax)} />
              {money.packagingFee > 0 && (
                <>
                  <Row label="Packaging" value={formatRwf(money.packagingFee)} />
                  <Row label="Tax on packaging" value={formatRwf(money.packagingTax)} />
                </>
              )}
              <Row label="Customer paid" value={formatRwf(money.total)} strong />
            </dl>
            <p className="mt-2 text-xs text-muted-foreground">
              Paid by {methodLabels[delivery.paymentMethod]}.
            </p>
            <dl className="mt-4 divide-y divide-border border-t border-border text-sm">
              <Row
                label="Tip (separate payment)"
                value={delivery.tip ? formatRwf(delivery.tip) : "None"}
              />
              <Row label="Driver earns" value={formatRwf(driverEarnings(delivery))} strong />
            </dl>
          </Card>
        </div>
      </div>
    </>
  );
}
