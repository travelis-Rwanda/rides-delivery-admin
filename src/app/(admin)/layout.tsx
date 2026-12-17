import { Suspense, type ReactNode } from "react";

import { Brand } from "@/components/brand";
import { Sidebar } from "@/components/sidebar";
import { PageSkeleton, TopbarSkeleton } from "@/components/skeletons";
import { Topbar } from "@/components/topbar";
import { requireAdmin } from "@/lib/auth";

// Keeps the page chrome away from anyone who is not signed in. It sits behind a
// Suspense boundary because it reads the session cookie. The real protection of
// the data is in lib/data/api.ts, because this check and the page below it run
// side by side.
async function AuthGate({ children }: { children: ReactNode }) {
  await requireAdmin();
  return <>{children}</>;
}

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen md:flex">
      <aside className="bg-card p-4 md:w-64 md:shrink-0">
        <div className="mb-5 px-3">
          <Brand />
        </div>
        <Suspense fallback={<div className="h-48" />}>
          <Sidebar />
        </Suspense>
      </aside>
      <div className="min-w-0 flex-1">
        <header className="flex items-center justify-end px-6 py-4">
          <Suspense fallback={<TopbarSkeleton />}>
            <Topbar />
          </Suspense>
        </header>
        <main className="mx-auto max-w-6xl p-6">
          <Suspense fallback={<PageSkeleton />}>
            <AuthGate>{children}</AuthGate>
          </Suspense>
        </main>
      </div>
    </div>
  );
}
