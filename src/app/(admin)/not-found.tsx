import Link from "next/link";

import { EmptyState } from "@/components/ui";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-md pt-10">
      <EmptyState
        title="We couldn’t find that"
        description="It may have been removed, or the link may be wrong."
      />
      <p className="mt-4 text-center text-sm">
        <Link href="/" className="font-medium text-link hover:underline">
          Back to the dashboard
        </Link>
      </p>
    </div>
  );
}
