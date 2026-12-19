import Form from "next/form";

import { StatusSelect } from "@/components/status-select";
import { tripStatuses, tripStatusLabels } from "@/lib/deliveries";

// One form for the whole filter bar: a status dropdown and the search box. The
// choices live in the address, so a filtered list can be bookmarked or shared.
export function DeliveryFilters({
  status,
  q,
}: {
  status: string;
  q: string;
}) {
  return (
    <Form
      action="/deliveries"
      role="search"
      className="mb-6 flex flex-wrap items-center gap-3"
    >
      <StatusSelect
        name="status"
        label="Show"
        defaultValue={status}
        groups={[
          {
            options: [
              { value: "active", label: "In progress" },
              { value: "completed", label: "Completed" },
              { value: "all", label: "All deliveries" },
            ],
          },
          {
            label: "Exact step",
            options: tripStatuses
              .filter((step) => step !== "completed")
              .map((step) => ({ value: step, label: tripStatusLabels[step] })),
          },
        ]}
      />
      <label htmlFor="q" className="sr-only">
        Search
      </label>
      <input
        id="q"
        name="q"
        type="search"
        defaultValue={q}
        placeholder="Search id, customer, driver or place"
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
  );
}
