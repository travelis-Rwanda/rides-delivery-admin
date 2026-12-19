"use client";

import { useActionState, useState } from "react";

import { MAX_REASON_LENGTH, MIN_REASON_LENGTH } from "@/lib/reviews";
import { decideReviewAction, type DecisionState } from "../actions";

const initial: DecisionState = {};

export function DecisionForm({ id, name }: { id: string; name: string }) {
  const [state, action, pending] = useActionState(decideReviewAction, initial);
  const [rejecting, setRejecting] = useState(false);

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="id" value={id} />

      {rejecting && (
        <div>
          <label htmlFor="reason" className="mb-1 block text-sm font-medium">
            Why is {name} being rejected?
          </label>
          <p className="mb-2 text-xs text-muted-foreground">
            The applicant will see this, so say what they can fix.
          </p>
          <textarea
            id="reason"
            name="reason"
            required
            minLength={MIN_REASON_LENGTH}
            maxLength={MAX_REASON_LENGTH}
            rows={3}
            className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
          />
        </div>
      )}

      <p role="alert" aria-live="polite" className="min-h-5 text-sm text-destructive">
        {state.error}
      </p>

      <div className="flex flex-wrap gap-2">
        {rejecting ? (
          <>
            <button
              type="submit"
              name="decision"
              value="reject"
              disabled={pending}
              className="rounded-xl bg-destructive px-4 py-2.5 text-sm font-medium text-destructive-foreground disabled:opacity-60"
            >
              {pending ? "Saving…" : "Confirm rejection"}
            </button>
            <button
              type="button"
              disabled={pending}
              onClick={() => setRejecting(false)}
              className="rounded-xl border border-border px-4 py-2.5 text-sm font-medium hover:bg-muted"
            >
              Cancel
            </button>
          </>
        ) : (
          <>
            <button
              type="submit"
              name="decision"
              value="approve"
              disabled={pending}
              className="rounded-xl bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground disabled:opacity-60"
            >
              {pending ? "Saving…" : "Approve"}
            </button>
            <button
              type="button"
              disabled={pending}
              onClick={() => setRejecting(true)}
              className="rounded-xl border border-border px-4 py-2.5 text-sm font-medium hover:bg-muted"
            >
              Reject…
            </button>
          </>
        )}
      </div>
    </form>
  );
}
