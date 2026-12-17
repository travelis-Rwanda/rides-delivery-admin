import { tripStatuses, tripStatusLabels } from "@/lib/deliveries";
import { formatDateTime } from "@/lib/time";
import type { Delivery } from "@/lib/types";

// Every step of the delivery, with when it happened or that it is still to come.
export function Timeline({ delivery }: { delivery: Delivery }) {
  const reached = tripStatuses.indexOf(delivery.status);
  return (
    <ol className="space-y-4">
      {tripStatuses.map((status, index) => {
        const done = index <= reached;
        const at = delivery.history[index]?.at;
        return (
          <li key={status} className="flex gap-3">
            <span
              aria-hidden="true"
              className={`mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full text-[10px] ${
                done
                  ? "bg-success text-success-foreground"
                  : "border border-border text-transparent"
              }`}
            >
              ✓
            </span>
            <div>
              <p
                className={`text-sm ${done ? "font-medium" : "text-muted-foreground"}`}
              >
                {tripStatusLabels[status]}
              </p>
              <p className="text-xs text-muted-foreground">
                {at ? formatDateTime(at) : "Not yet"}
                {status === "in-transit" && delivery.pickupConfirmedAt
                  ? ` · customer confirmed pickup ${formatDateTime(delivery.pickupConfirmedAt)}`
                  : ""}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
