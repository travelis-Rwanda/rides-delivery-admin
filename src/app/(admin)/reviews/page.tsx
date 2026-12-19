import type { Metadata } from "next";
import Link from "next/link";

import { FilterTabs, SearchForm } from "@/components/filters";
import { KindBadge, ReviewStatusBadge } from "@/components/badges";
import { EmptyState, PageHeader } from "@/components/ui";
import { listReviews } from "@/lib/data/api";
import { listHref, parseReviewFilter } from "@/lib/filters";
import { reviewKindLabels, reviewStatusLabels } from "@/lib/reviews";
import { formatDateTime, timeAgo } from "@/lib/time";

export const metadata: Metadata = { title: "Registrations" };

export default async function ReviewsPage(props: PageProps<"/reviews">) {
  const filter = parseReviewFilter(await props.searchParams);
  const { reviews, nowMs } = await listReviews(filter);

  const current = { status: filter.status, kind: filter.kind, q: filter.q };
  const href = (changes: Record<string, string | undefined>) =>
    listHref("/reviews", current, changes);

  return (
    <>
      <PageHeader
        title="Registrations"
        description="Shops, restaurants and drivers who have applied to join. Review each one before they can start."
      />

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <FilterTabs
          label="Status"
          options={[
            { label: reviewStatusLabels.pending, href: href({ status: "pending" }), active: filter.status === "pending" },
            { label: reviewStatusLabels.approved, href: href({ status: "approved" }), active: filter.status === "approved" },
            { label: reviewStatusLabels.rejected, href: href({ status: "rejected" }), active: filter.status === "rejected" },
            { label: "All", href: href({ status: "all" }), active: filter.status === "all" },
          ]}
        />
        <SearchForm
          action="/reviews"
          value={filter.q}
          keep={{ status: filter.status, kind: filter.kind }}
          placeholder="Search name, phone or address"
        />
      </div>
      <div className="mb-6">
        <FilterTabs
          label="Type"
          options={[
            { label: "All types", href: href({ kind: undefined }), active: !filter.kind },
            { label: `${reviewKindLabels.shop}s`, href: href({ kind: "shop" }), active: filter.kind === "shop" },
            { label: `${reviewKindLabels.restaurant}s`, href: href({ kind: "restaurant" }), active: filter.kind === "restaurant" },
            { label: `${reviewKindLabels.driver}s`, href: href({ kind: "driver" }), active: filter.kind === "driver" },
          ]}
        />
      </div>

      {reviews.length === 0 ? (
        <EmptyState
          title={
            filter.status === "pending" && !filter.q && !filter.kind
              ? "All caught up"
              : "Nothing matches"
          }
          description={
            filter.status === "pending" && !filter.q && !filter.kind
              ? "No registrations are waiting for review."
              : "Try a different filter or search."
          }
        />
      ) : (
        <div className="overflow-x-auto rounded-[20px] bg-card">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">Registrations</caption>
            <thead className="border-b border-border text-xs text-muted-foreground uppercase">
              <tr>
                <th scope="col" className="px-4 py-3 font-medium">Name</th>
                <th scope="col" className="px-4 py-3 font-medium">Type</th>
                <th scope="col" className="px-4 py-3 font-medium">Applied</th>
                <th scope="col" className="px-4 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {reviews.map((review) => (
                <tr key={review.id}>
                  <td className="px-4 py-3">
                    <Link href={`/reviews/${review.id}`} className="font-medium text-link hover:underline">
                      {review.name}
                    </Link>
                    <span className="block text-xs text-muted-foreground">
                      {review.applicant} · {review.phone}
                    </span>
                  </td>
                  <td className="px-4 py-3"><KindBadge kind={review.kind} /></td>
                  <td className="px-4 py-3">
                    {formatDateTime(review.submittedAt)}
                    <span className="block text-xs text-muted-foreground">
                      {timeAgo(review.submittedAt, nowMs)}
                    </span>
                  </td>
                  <td className="px-4 py-3"><ReviewStatusBadge status={review.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
