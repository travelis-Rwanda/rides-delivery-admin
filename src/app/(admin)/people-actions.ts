"use server";

import { revalidatePath } from "next/cache";

import { requireAdmin } from "@/lib/auth";
import { setAccountStatus, type AccountKind } from "@/lib/data/api";

export type AccountStatusState = { error?: string };

const kinds: AccountKind[] = ["customer", "driver", "merchant"];
const listPath: Record<AccountKind, string> = {
  customer: "/customers",
  driver: "/drivers",
  merchant: "/merchants",
};

// Suspend or reactivate an account. The role is checked again inside the data
// layer, because an action can be called directly and not only from the page.
export async function setAccountStatusAction(
  _previous: AccountStatusState,
  formData: FormData,
): Promise<AccountStatusState> {
  await requireAdmin();
  const kind = String(formData.get("kind") ?? "") as AccountKind;
  const id = String(formData.get("id") ?? "");
  const change = formData.get("change");
  const reason = String(formData.get("reason") ?? "");

  if (!kinds.includes(kind) || (change !== "suspend" && change !== "reactivate"))
    return { error: "That request was not understood." };

  const result = await setAccountStatus(kind, id, change, reason);
  if (!result.ok) return { error: result.error };

  revalidatePath(listPath[kind]);
  revalidatePath(`${listPath[kind]}/${id}`);
  revalidatePath("/audit");
  return {};
}
