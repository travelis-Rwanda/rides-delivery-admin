"use client";

import { useActionState, useState } from "react";

import { refundAction, type RefundState } from "@/app/(admin)/payments/actions";
import { MAX_REFUND_REASON, MIN_REFUND_REASON } from "@/lib/payments";

const initial: RefundState = {};

// Refund a payment in full, with a reason that goes into the audit log.
export function RefundForm({ id, amount }: { id: string; amount: string }) {
  const [state, action, pending] = useActionState(refundAction, initial);
  const [asking, setAsking] = useState(false);

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="id" value={id} />
      {asking && (
        <div>
          <label htmlFor="reason" className="mb-1 block text-sm font-medium">
            Why is {amount} being refunded?
          </label>
          <p className="mb-2 text-xs text-muted-foreground">
            This is saved in the audit log. A refund is for the full amount and cannot be undone.
          </p>
          <textarea
            id="reason"
            name="reason"
            required
            minLength={MIN_REFUND_REASON}
            maxLength={MAX_REFUND_REASON}
            rows={3}
            className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
          />
        </div>
      )}
      <p role="alert" aria-live="polite" className="min-h-5 text-sm text-destructive">
        {state.error}
      </p>
      <div className="flex flex-wrap gap-2">
        {asking ? (
          <>
            <button
              type="submit"
              disabled={pending}
              className="rounded-xl bg-destructive px-4 py-2.5 text-sm font-medium text-destructive-foreground disabled:opacity-60"
            >
              {pending ? "Refunding…" : `Confirm refund of ${amount}`}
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
            Refund this payment…
          </button>
        )}
      </div>
    </form>
  );
}
