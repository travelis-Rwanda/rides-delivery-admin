import type { Metadata } from "next";

import { Badge } from "@/components/badges";
import { NewStaffForm, StaffRowActions } from "@/components/staff-forms";
import { Card, PageHeader } from "@/components/ui";
import { listStaff } from "@/lib/data/api";
import { roleDescriptions, roleLabels, roles } from "@/lib/permissions";
import { formatDate, formatDateTime } from "@/lib/time";

export const metadata: Metadata = { title: "Staff" };

export default async function StaffPage() {
  const { me, accounts } = await listStaff();

  return (
    <>
      <PageHeader
        title="Staff"
        description="Who can sign in to the admin, and what each person can do. Every change here is recorded in the audit log."
      />

      <div className="space-y-6">
        <Card title="Roles">
          <dl className="grid gap-4 sm:grid-cols-2">
            {roles.map((role) => (
              <div key={role}>
                <dt className="text-sm font-medium">{roleLabels[role]}</dt>
                <dd className="text-sm text-muted-foreground">{roleDescriptions[role]}</dd>
              </div>
            ))}
          </dl>
        </Card>

        <Card title="Add a staff account">
          <NewStaffForm />
        </Card>

        <div className="overflow-x-auto rounded-[20px] bg-card">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">Staff accounts</caption>
            <thead className="border-b border-border text-xs text-muted-foreground uppercase">
              <tr>
                <th scope="col" className="px-4 py-3 font-medium">Person</th>
                <th scope="col" className="px-4 py-3 font-medium">Role</th>
                <th scope="col" className="px-4 py-3 font-medium">Last signed in</th>
                <th scope="col" className="px-4 py-3 font-medium">Status</th>
                <th scope="col" className="px-4 py-3 font-medium">Manage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {accounts.map((account) => (
                <tr key={account.id}>
                  <td className="px-4 py-3">
                    <span className="font-medium">{account.name}</span>
                    {account.id === me.id && <span className="ml-2 text-xs text-muted-foreground">(you)</span>}
                    <span className="block text-xs text-muted-foreground">
                      {account.email}
                      {account.createdAt && ` · Added ${formatDate(account.createdAt)}`}
                    </span>
                  </td>
                  <td className="px-4 py-3">{roleLabels[account.role]}</td>
                  <td className="px-4 py-3">
                    {account.fixed ? "—" : account.lastSignInAt ? formatDateTime(account.lastSignInAt) : "Never"}
                  </td>
                  <td className="px-4 py-3">
                    <Badge tone={account.active ? "success" : "neutral"}>
                      {account.active ? "Active" : "Switched off"}
                    </Badge>
                  </td>
                  <td className="px-4 py-3">
                    {account.fixed ? (
                      <span className="text-xs text-muted-foreground">Set in the site settings</span>
                    ) : account.id === me.id ? (
                      <span className="text-xs text-muted-foreground">You cannot change your own account</span>
                    ) : (
                      <StaffRowActions id={account.id} role={account.role} active={account.active} />
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
