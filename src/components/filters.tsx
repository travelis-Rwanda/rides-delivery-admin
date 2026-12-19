import Form from "next/form";
import Link from "next/link";

type Option = { label: string; href: string; active: boolean };

// Filter choices as links, so a filtered list can be bookmarked or shared.
export function FilterTabs({
  label,
  options,
}: {
  label: string;
  options: Option[];
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1">
      {options.map((option) => (
        <Link
          key={option.label}
          href={option.href}
          aria-current={option.active ? "true" : undefined}
          className={`rounded-xl border px-3 py-1.5 text-sm transition ${
            option.active
              ? "border-primary bg-secondary font-medium text-link"
              : "border-border bg-card text-muted-foreground hover:text-foreground"
          }`}
        >
          {option.label}
        </Link>
      ))}
    </div>
  );
}

// A search box that keeps the other filters. It works without JavaScript.
export function SearchForm({
  action,
  value,
  keep,
  placeholder,
}: {
  action: string;
  value: string;
  keep: Record<string, string | undefined>;
  placeholder: string;
}) {
  return (
    <Form action={action} role="search" className="flex gap-2">
      {Object.entries(keep).map(
        ([name, v]) =>
          v && <input key={name} type="hidden" name={name} value={v} />,
      )}
      <label htmlFor="q" className="sr-only">
        Search
      </label>
      <input
        id="q"
        name="q"
        type="search"
        defaultValue={value}
        placeholder={placeholder}
        maxLength={80}
        className="w-64 max-w-full rounded-xl border border-border bg-card px-3 py-1.5 text-sm"
      />
      <button
        type="submit"
        className="rounded-xl bg-secondary px-3 py-1.5 text-sm font-medium text-link hover:opacity-80"
      >
        Search
      </button>
    </Form>
  );
}
