"use client";

import { useActionState, useState } from "react";

import {
  setAccountStatusAction,
  type AccountStatusState,
} from "@/app/(admin)/people-actions";
import { MAX_SUSPENSION_REASON, MIN_SUSPENSION_REASON } from "@/lib/people";

const initial: AccountStatusState = {};

// Switch an account off, with a reason, or back on. A driver in the middle of a
// delivery cannot be suspended, and says why.
export function AccountStatusForm({
  kind,
  id,
  name,
  suspended,
  blockedReason,
}: {
  kind: "customer" | "driver" | "merchant";
  id: string;
  name: string;
  suspended: boolean;
  blockedReason?: string;
}) {
  const [state, action, pending] = useActionState(setAccountStatusAction, initial);
  const [asking, setAsking] = useState(false);

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="id" value={id} />

      {suspended ? (
        <>
          <p className="text-sm text-muted-foreground">
            {name} cannot use the app while suspended. Reactivating lets them back in straight away.
          </p>
          <button
            type="submit"
            name="change"
            value="reactivate"
            disabled={pending}
            className="rounded-xl bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground disabled:opacity-60"
          >
            {pending ? "Saving…" : "Reactivate account"}
          </button>
        </>
      ) : blockedReason ? (
        <p className="rounded-xl bg-warning-muted px-3 py-2 text-sm">{blockedReason}</p>
      ) : (
        <>
          {asking && (
            <div>
              <label htmlFor="reason" className="mb-1 block text-sm font-medium">
                Why is {name} being suspended?
              </label>
              <p className="mb-2 text-xs text-muted-foreground">
                This is saved in the audit log.
              </p>
              <textarea
                id="reason"
                name="reason"
                required
                minLength={MIN_SUSPENSION_REASON}
                maxLength={MAX_SUSPENSION_REASON}
                rows={3}
                className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
              />
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            {asking ? (
              <>
                <button
                  type="submit"
                  name="change"
                  value="suspend"
                  disabled={pending}
                  className="rounded-xl bg-destructive px-4 py-2.5 text-sm font-medium text-destructive-foreground disabled:opacity-60"
                >
                  {pending ? "Saving…" : "Confirm suspension"}
                </button>
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => setAsking(false)}
                  className="rounded-xl border border-border px-4 py-2.5 text-sm font-medium hover:bg-muted"
                >
                  Cancel
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setAsking(true)}
                className="rounded-xl border border-border px-4 py-2.5 text-sm font-medium hover:bg-muted"
              >
                Suspend account…
              </button>
            )}
          </div>
        </>
      )}

      <p role="alert" aria-live="polite" className="min-h-5 text-sm text-destructive">
        {state.error}
      </p>
    </form>
  );
}
