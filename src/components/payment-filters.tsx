import Form from "next/form";

import { StatusSelect } from "@/components/status-select";
import { periodLabels, paymentStatusLabels, type Period } from "@/lib/payments";

// One form for the whole filter bar. The choices live in the address, so a
// filtered list can be bookmarked, shared, or exported as it is shown.
export function PaymentFilters({
  period,
  status,
  kind,
  q,
}: {
  period: string;
  status: string;
  kind: string;
  q: string;
}) {
  return (
    <Form action="/payments" role="search" className="mb-6 flex flex-wrap items-center gap-3">
      <StatusSelect
        name="period"
        label="Period"
        defaultValue={period}
        groups={[
          {
            options: (Object.keys(periodLabels) as Period[]).map((key) => ({
              value: key,
              label: periodLabels[key],
            })),
          },
        ]}
      />
      <StatusSelect
        name="status"
        label="Status"
        defaultValue={status}
        groups={[
          {
            options: [
              { value: "all", label: "All" },
              ...(["succeeded", "pending", "failed", "refunded"] as const).map((key) => ({
                value: key,
                label: paymentStatusLabels[key],
              })),
            ],
          },
        ]}
      />
      <StatusSelect
        name="kind"
        label="Type"
        defaultValue={kind}
        groups={[
          {
            options: [
              { value: "all", label: "Deliveries and tips" },
              { value: "delivery", label: "Deliveries" },
              { value: "tip", label: "Tips" },
            ],
          },
        ]}
      />
      <label htmlFor="q" className="sr-only">Search</label>
      <input
        id="q"
        name="q"
        type="search"
        defaultValue={q}
        placeholder="Search payment, customer, phone or reference"
        maxLength={80}
        className="w-96 max-w-full rounded-xl border border-border bg-card px-3 py-2 text-sm"
      />
      <button
        type="submit"
        className="rounded-xl bg-secondary px-4 py-2 text-sm font-medium text-link hover:opacity-80"
      >
        Search
      </button>
    </Form>
  );
}
