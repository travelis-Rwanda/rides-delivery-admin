"use client";

import { useActionState } from "react";

import {
  changePasswordAction,
  type PasswordState,
} from "@/app/(admin)/account/actions";
import { MIN_PASSWORD_LENGTH } from "@/lib/password";

const initial: PasswordState = {};
const input = "w-full rounded-xl border border-border bg-background px-3 py-2 text-sm";

export function ChangePasswordForm() {
  const [state, action, pending] = useActionState(changePasswordAction, initial);
  return (
    <form action={action} className="max-w-sm space-y-4">
      <div>
        <label htmlFor="current" className="mb-1 block text-sm font-medium">Current password</label>
        <input id="current" name="current" type="password" autoComplete="current-password" required className={input} />
      </div>
      <div>
        <label htmlFor="next" className="mb-1 block text-sm font-medium">New password</label>
        <input id="next" name="next" type="password" autoComplete="new-password" required minLength={MIN_PASSWORD_LENGTH} className={input} />
        <p className="mt-1 text-xs text-muted-foreground">At least {MIN_PASSWORD_LENGTH} characters.</p>
      </div>
      <div>
        <label htmlFor="confirm" className="mb-1 block text-sm font-medium">Confirm new password</label>
        <input id="confirm" name="confirm" type="password" autoComplete="new-password" required className={input} />
      </div>
      <p role="alert" aria-live="polite" className="min-h-5 text-sm text-destructive">{state.error}</p>
      {state.done && !pending && (
        <p role="status" className="text-sm">Your password was changed.</p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="rounded-xl bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground disabled:opacity-60"
      >
        {pending ? "Saving…" : "Change password"}
      </button>
    </form>
  );
}
