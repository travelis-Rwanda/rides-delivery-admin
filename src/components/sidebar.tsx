import { Nav, type NavGroup } from "@/components/nav";
import { requireAdmin } from "@/lib/auth";
import { can } from "@/lib/permissions";

// Builds the links for whoever is signed in. It reads the session, so it always
// sits inside a Suspense boundary.
export async function Sidebar() {
  const admin = await requireAdmin();
  const groups: NavGroup[] = [
    {
      label: "Monitor",
      items: [
        { href: "/", label: "Dashboard" },
        ...(can(admin.role, "reviews.view") ? [{ href: "/reviews", label: "Registrations" }] : []),
        ...(can(admin.role, "deliveries.view") ? [{ href: "/deliveries", label: "Deliveries" }] : []),
      ],
    },
    ...(can(admin.role, "people.view")
      ? [
          {
            label: "People",
            items: [
              { href: "/customers", label: "Customers" },
              { href: "/drivers", label: "Drivers" },
              { href: "/merchants", label: "Shops & restaurants" },
            ],
          },
        ]
      : []),
    ...(can(admin.role, "payments.view") || can(admin.role, "payouts.view")
      ? [
          {
            label: "Money",
            items: [
              ...(can(admin.role, "payments.view") ? [{ href: "/payments", label: "Payments" }] : []),
              ...(can(admin.role, "payouts.view") ? [{ href: "/payouts", label: "Payouts" }] : []),
            ],
          },
        ]
      : []),
    ...(can(admin.role, "staff.manage") || can(admin.role, "audit.view")
      ? [
          {
            label: "Admin",
            items: [
              ...(can(admin.role, "staff.manage") ? [{ href: "/staff", label: "Staff" }] : []),
              ...(can(admin.role, "audit.view") ? [{ href: "/audit", label: "Audit log" }] : []),
            ],
          },
        ]
      : []),
  ];
  return <Nav groups={groups} />;
}
