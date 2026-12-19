"use client";

type Option = { value: string; label: string };
type Group = { label?: string; options: Option[] };

// A dropdown that applies itself as soon as a choice is made. Inside a form it
// still works without JavaScript: pick, then press the form's button.
export function StatusSelect({
  name,
  label,
  defaultValue,
  groups,
}: {
  name: string;
  label: string;
  defaultValue: string;
  groups: Group[];
}) {
  return (
    <div className="flex items-center gap-2">
      <label htmlFor={name} className="text-sm text-muted-foreground">
        {label}
      </label>
      <select
        id={name}
        name={name}
        defaultValue={defaultValue}
        onChange={(event) => event.currentTarget.form?.requestSubmit()}
        className="min-w-48 rounded-xl border border-border bg-card px-3 py-2 text-sm"
      >
        {groups.map((group, index) =>
          group.label ? (
            <optgroup key={index} label={group.label}>
              {group.options.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </optgroup>
          ) : (
            group.options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))
          ),
        )}
      </select>
    </div>
  );
}
