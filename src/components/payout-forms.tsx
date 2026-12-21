"use client";

import { useActionState, useState } from "react";

import {
  cancelPayoutAction,
  createPayoutAction,
  markPaidAction,
  type PayoutState,
} from "@/app/(admin)/payouts/actions";
import {
  MAX_CANCEL_REASON,
  MAX_REFERENCE,
  MIN_CANCEL_REASON,
  MIN_REFERENCE,
} from "@/lib/payouts";

const initial: PayoutState = {};

// One driver's "Create payout" button. The payout starts as waiting, and is
// marked paid later, once the transfer has been made.
export function CreatePayoutButton({ driverId, driverName }: { driverId: string; driverName: string }) {
  const [state, action, pending] = useActionState(createPayoutAction, initial);
  return (
    <form action={action} className="flex flex-col items-end gap-1">
      <input type="hidden" name="driverId" value={driverId} />
      <button
        type="submit"
        disabled={pending}
        aria-label={`Create a payout for ${driverName}`}
        className="rounded-xl bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground disabled:opacity-60"
      >
        {pending ? "Creating…" : "Create payout"}
      </button>
      {state.error && (
        <p role="alert" className="text-xs text-destructive">
          {state.error}
        </p>
      )}
    </form>
  );
}

export function PayoutActions({ id, amount }: { id: string; amount: string }) {
  const [paidState, paidAction, paidPending] = useActionState(markPaidAction, initial);
  const [cancelState, cancelAction, cancelPending] = useActionState(cancelPayoutAction, initial);
  const [cancelling, setCancelling] = useState(false);
  const error = paidState.error ?? cancelState.error;

  return (
    <div className="space-y-5">
      <form action={paidAction} className="space-y-3">
        <input type="hidden" name="id" value={id} />
        <div>
          <label htmlFor="reference" className="mb-1 block text-sm font-medium">
            Transfer reference
          </label>
          <p className="mb-2 text-xs text-muted-foreground">
            Send {amount} to the driver by Mobile Money first, then enter the provider&apos;s reference here.
          </p>
          <input
            id="reference"
            name="reference"
            required
            minLength={MIN_REFERENCE}
            maxLength={MAX_REFERENCE}
            autoComplete="off"
            className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
          />
        </div>
        <button
          type="submit"
          disabled={paidPending}
          className="rounded-xl bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground disabled:opacity-60"
        >
          {paidPending ? "Saving…" : "Mark as paid"}
        </button>
      </form>

      <form action={cancelAction} className="space-y-3 border-t border-border pt-5">
        <input type="hidden" name="id" value={id} />
        {cancelling && (
          <div>
            <label htmlFor="cancel-reason" className="mb-1 block text-sm font-medium">
              Why is this payout being cancelled?
            </label>
            <textarea
              id="cancel-reason"
              name="reason"
              required
              minLength={MIN_CANCEL_REASON}
              maxLength={MAX_CANCEL_REASON}
              rows={2}
              className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
            />
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          {cancelling ? (
            <>
              <button
                type="submit"
                disabled={cancelPending}
                className="rounded-xl bg-destructive px-4 py-2.5 text-sm font-medium text-destructive-foreground disabled:opacity-60"
              >
                {cancelPending ? "Cancelling…" : "Confirm cancellation"}
              </button>
              <button
                type="button"
                onClick={() => setCancelling(false)}
                className="rounded-xl border border-border px-4 py-2.5 text-sm font-medium hover:bg-muted"
              >
                Keep it
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setCancelling(true)}
              className="rounded-xl border border-border px-4 py-2.5 text-sm font-medium hover:bg-muted"
            >
              Cancel this payout…
            </button>
          )}
        </div>
      </form>

      <p role="alert" aria-live="polite" className="min-h-5 text-sm text-destructive">
        {error}
      </p>
    </div>
  );
}
