import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { KindBadge, ReviewStatusBadge } from "@/components/badges";
import { Card, Detail, PageHeader } from "@/components/ui";
import { requirePermission } from "@/lib/auth";
import { getReview } from "@/lib/data/api";
import { can } from "@/lib/permissions";
import { formatDateTime } from "@/lib/time";
import { DecisionForm } from "./decision-form";

export const metadata: Metadata = { title: "Registration" };

export default async function ReviewPage(props: PageProps<"/reviews/[id]">) {
  const { id } = await props.params;
  const admin = await requirePermission("reviews.view");
  const review = await getReview(id);
  if (!review) notFound();

  return (
    <>
      <p className="mb-3 text-sm">
        <Link href="/reviews" className="text-muted-foreground hover:text-foreground">
          ← Registrations
        </Link>
      </p>
      <PageHeader
        title={review.name}
        actions={
          <div className="flex gap-2">
            <KindBadge kind={review.kind} />
            <ReviewStatusBadge status={review.status} />
          </div>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card title="Application" className="lg:col-span-2">
          <dl className="grid gap-5 sm:grid-cols-2">
            <Detail label="Applicant">{review.applicant}</Detail>
            <Detail label="Phone">
              <a href={`tel:${review.phone}`} className="text-link hover:underline">
                {review.phone}
              </a>
            </Detail>
            {review.category && <Detail label="Category">{review.category}</Detail>}
            {review.vehicle && <Detail label="Vehicle">{review.vehicle}</Detail>}
            <Detail label="Address">{review.address}</Detail>
            <Detail label="Applied">{formatDateTime(review.submittedAt)}</Detail>
            <Detail label="Reference">{review.id}</Detail>
          </dl>
        </Card>

        <Card title="Decision">
          {review.status === "pending" ? (
            can(admin.role, "reviews.decide") ? (
              <DecisionForm id={review.id} name={review.name} />
            ) : (
              <p className="text-sm text-muted-foreground">
                Your role can view registrations but not decide them.
              </p>
            )
          ) : (
            <dl className="space-y-4">
              <Detail label="Outcome">
                <ReviewStatusBadge status={review.status} />
              </Detail>
              <Detail label="Decided by">{review.decidedBy}</Detail>
              <Detail label="When">
                {review.decidedAt ? formatDateTime(review.decidedAt) : "—"}
              </Detail>
              {review.reason && <Detail label="Reason given">{review.reason}</Detail>}
            </dl>
          )}
        </Card>
      </div>
    </>
  );
}
