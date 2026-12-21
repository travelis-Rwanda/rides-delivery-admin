"use server";

import { revalidatePath } from "next/cache";

import { requireAdmin } from "@/lib/auth";
import {
  cancelPayoutById,
  createPayoutFor,
  markPayoutPaid,
} from "@/lib/data/api";

export type PayoutState = { error?: string };

const refresh = (id?: string) => {
  revalidatePath("/payouts");
  if (id) revalidatePath(`/payouts/${id}`);
  revalidatePath("/drivers");
  revalidatePath("/audit");
};

// Each action checks the signed-in person again, and the data layer checks that
// their role may manage payouts.
export async function createPayoutAction(
  _previous: PayoutState,
  formData: FormData,
): Promise<PayoutState> {
  await requireAdmin();
  const result = await createPayoutFor(String(formData.get("driverId") ?? ""));
  if (!result.ok) return { error: result.error };
  refresh();
  return {};
}

export async function markPaidAction(
  _previous: PayoutState,
  formData: FormData,
): Promise<PayoutState> {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const result = await markPayoutPaid(id, String(formData.get("reference") ?? ""));
  if (!result.ok) return { error: result.error };
  refresh(id);
  return {};
}

export async function cancelPayoutAction(
  _previous: PayoutState,
  formData: FormData,
): Promise<PayoutState> {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const result = await cancelPayoutById(id, String(formData.get("reason") ?? ""));
  if (!result.ok) return { error: result.error };
  refresh(id);
  return {};
}
