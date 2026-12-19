import Form from "next/form";

import { StatusSelect } from "@/components/status-select";

// The filter bar for the people lists: a status dropdown, an optional type
// dropdown, and a search box, all in one form. The choices live in the address.
export function PeopleFilters({
  action,
  status,
  q,
  kind,
  placeholder,
}: {
  action: string;
  status: string;
  q: string;
  kind?: string; // only for the shops and restaurants list
  placeholder: string;
}) {
  return (
    <Form action={action} role="search" className="mb-6 flex flex-wrap items-center gap-3">
      {kind !== undefined && (
        <StatusSelect
          name="kind"
          label="Type"
          defaultValue={kind}
          groups={[
            {
              options: [
                { value: "all", label: "Shops and restaurants" },
                { value: "shop", label: "Shops" },
                { value: "restaurant", label: "Restaurants" },
              ],
            },
          ]}
        />
      )}
      <StatusSelect
        name="status"
        label="Show"
        defaultValue={status}
        groups={[
          {
            options: [
              { value: "all", label: "All accounts" },
              { value: "active", label: "Active" },
              { value: "suspended", label: "Suspended" },
            ],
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
        placeholder={placeholder}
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
