import type { Metadata } from "next";

import { ChangePasswordForm } from "@/components/change-password-form";
import { Card, Detail, PageHeader } from "@/components/ui";
import { OWNER_ID, requireAdmin } from "@/lib/auth";
import { roleDescriptions, roleLabels } from "@/lib/permissions";

export const metadata: Metadata = { title: "My account" };

export default async function AccountPage() {
  const admin = await requireAdmin();
  return (
    <>
      <PageHeader title="My account" />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="You">
          <dl className="grid gap-5 sm:grid-cols-2">
            <Detail label="Name">{admin.name}</Detail>
            <Detail label="Email">{admin.email}</Detail>
            <Detail label="Role">
              {roleLabels[admin.role]}
              <span className="block text-xs text-muted-foreground">{roleDescriptions[admin.role]}</span>
            </Detail>
          </dl>
        </Card>
        <Card title="Password">
          {admin.id === OWNER_ID ? (
            <p className="text-sm text-muted-foreground">
              The owner’s password is set in the site settings (ADMIN_PASSWORD), so it is changed there.
            </p>
          ) : (
            <ChangePasswordForm />
          )}
        </Card>
      </div>
    </>
  );
}
