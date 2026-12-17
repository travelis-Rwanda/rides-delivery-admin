import type { Metadata } from "next";
import Link from "next/link";

import { EmptyState } from "@/components/ui";

export const metadata: Metadata = { title: "No access" };

export default function NoAccessPage() {
  return (
    <div className="mx-auto max-w-md pt-10">
      <EmptyState
        title="You don’t have access to that"
        description="Your role doesn’t include this area. If you need it, ask the owner."
      />
      <p className="mt-4 text-center text-sm">
        <Link href="/" className="font-medium text-link hover:underline">
          Back to the dashboard
        </Link>
      </p>
    </div>
  );
}
