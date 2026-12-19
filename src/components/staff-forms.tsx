"use client";

import { useActionState } from "react";

import {
  changeRoleAction,
  createStaffAction,
  setActiveAction,
  type StaffState,
} from "@/app/(admin)/staff/actions";
import { roleDescriptions, roleLabels, roles } from "@/lib/permissions";
import { MIN_PASSWORD_LENGTH } from "@/lib/password";
import type { Role } from "@/lib/types";

const initial: StaffState = {};
const input = "w-full rounded-xl border border-border bg-background px-3 py-2 text-sm";

export function NewStaffForm() {
  const [state, action, pending] = useActionState(createStaffAction, initial);

  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2">
      <div>
        <label htmlFor="name" className="mb-1 block text-sm font-medium">Full name</label>
        <input id="name" name="name" required maxLength={80} className={input} />
      </div>
      <div>
        <label htmlFor="email" className="mb-1 block text-sm font-medium">Email</label>
        <input id="email" name="email" type="email" required maxLength={120} autoComplete="off" className={input} />
      </div>
      <div>
        <label htmlFor="role" className="mb-1 block text-sm font-medium">Role</label>
        <select id="role" name="role" required defaultValue="reviewer" className={input}>
          {roles.map((role) => (
            <option key={role} value={role}>
              {roleLabels[role]}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="password" className="mb-1 block text-sm font-medium">Temporary password</label>
        <input
          id="password"
          name="password"
          type="text"
          required
          minLength={MIN_PASSWORD_LENGTH}
          autoComplete="off"
          className={input}
        />
        <p className="mt-1 text-xs text-muted-foreground">
          At least {MIN_PASSWORD_LENGTH} characters. Share it privately. They can change it after signing in.
        </p>
      </div>
      <div className="sm:col-span-2">
        <p role="alert" aria-live="polite" className="min-h-5 text-sm text-destructive">
          {state.error}
        </p>
        {state.done && !pending && (
          <p role="status" className="text-sm text-foreground">
            Account created. It appears in the list below.
          </p>
        )}
        <button
          type="submit"
          disabled={pending}
          className="mt-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground disabled:opacity-60"
        >
          {pending ? "Adding…" : "Add staff account"}
        </button>
      </div>
    </form>
  );
}

export function StaffRowActions({
  id,
  role,
  active,
}: {
  id: string;
  role: Role;
  active: boolean;
}) {
  const [roleState, roleAction, rolePending] = useActionState(changeRoleAction, initial);
  const [activeState, activeAction, activePending] = useActionState(setActiveAction, initial);
  const error = roleState.error ?? activeState.error;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <form action={roleAction}>
        <input type="hidden" name="id" value={id} />
        <label htmlFor={`role-${id}`} className="sr-only">Role</label>
        <select
          id={`role-${id}`}
          name="role"
          defaultValue={role}
          disabled={rolePending}
          onChange={(event) => event.currentTarget.form?.requestSubmit()}
          className="rounded-xl border border-border bg-card px-2 py-1.5 text-sm"
        >
          {roles.map((r) => (
            <option key={r} value={r} title={roleDescriptions[r]}>
              {roleLabels[r]}
            </option>
          ))}
        </select>
      </form>
      <form action={activeAction}>
        <input type="hidden" name="id" value={id} />
        <input type="hidden" name="active" value={String(!active)} />
        <button
          type="submit"
          disabled={activePending}
          className="rounded-xl border border-border px-3 py-1.5 text-sm font-medium hover:bg-muted disabled:opacity-60"
        >
          {active ? "Switch off" : "Switch on"}
        </button>
      </form>
      {error && (
        <p role="alert" className="basis-full text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
