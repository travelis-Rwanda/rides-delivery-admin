"use server";

import { revalidatePath } from "next/cache";

import { requireAdmin } from "@/lib/auth";
import { refundPayment } from "@/lib/data/api";

export type RefundState = { error?: string };

// The role is checked again inside the data layer, because an action can be
// called directly and not only from the page.
export async function refundAction(
  _previous: RefundState,
  formData: FormData,
): Promise<RefundState> {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const result = await refundPayment(id, String(formData.get("reason") ?? ""));
  if (!result.ok) return { error: result.error };
  revalidatePath("/payments");
  revalidatePath(`/payments/${id}`);
  revalidatePath("/payouts");
  revalidatePath("/audit");
  revalidatePath("/");
  return {};
}
