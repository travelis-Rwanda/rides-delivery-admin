"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export type NavItem = { href: string; label: string };
export type NavGroup = { label?: string; items: NavItem[] };

// The sidebar links. The current page is marked for screen readers as well as
// by colour. Which links appear depends on the signed-in person's role.
export function Nav({ groups }: { groups: NavGroup[] }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Main" className="space-y-5">
      {groups.map((group, index) => (
        <div key={group.label ?? index}>
          {group.label && (
            <p className="mb-1 px-3 text-[10px] font-medium tracking-[1.6px] text-muted-foreground uppercase">
              {group.label}
            </p>
          )}
          <div className="flex gap-1 md:flex-col">
            {group.items.map((item) => {
              const current =
                item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={current ? "page" : undefined}
                  className={`rounded-xl px-3 py-2 text-sm font-medium transition ${
                    current
                      ? "bg-secondary text-link"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );
}
