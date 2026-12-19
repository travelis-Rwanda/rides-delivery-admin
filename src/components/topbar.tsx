import Link from "next/link";

import { signOut } from "@/app/(admin)/actions";
import { requireAdmin } from "@/lib/auth";
import { roleLabels } from "@/lib/permissions";

// Who is signed in, their role, and the way out. It reads the session, so it
// always sits inside a Suspense boundary.
export async function Topbar() {
  const admin = await requireAdmin();
  return (
    <div className="flex items-center gap-3 text-sm">
      <Link href="/account" className="text-right hover:opacity-80" title="My account">
        <span className="block font-medium">{admin.name}</span>
        <span className="block text-xs text-muted-foreground">{roleLabels[admin.role]}</span>
      </Link>
      <form action={signOut}>
        <button
          type="submit"
          className="rounded-xl border border-border px-3 py-1.5 font-medium hover:bg-muted"
        >
          Sign out
        </button>
      </form>
    </div>
  );
}
