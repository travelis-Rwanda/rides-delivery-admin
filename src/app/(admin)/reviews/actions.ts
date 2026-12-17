"use server";

import { revalidatePath } from "next/cache";

import { requireAdmin } from "@/lib/auth";
import { decide } from "@/lib/data/api";

export type DecisionState = { error?: string };

// Approve or reject a registration. The admin is checked again here, because an
// action can be called directly and not only from the page.
export async function decideReviewAction(
  _previous: DecisionState,
  formData: FormData,
): Promise<DecisionState> {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const decision = formData.get("decision");
  const reason = String(formData.get("reason") ?? "");

  if (decision !== "approve" && decision !== "reject")
    return { error: "Choose approve or reject." };

  const result = await decide(id, decision, reason);
  if (!result.ok) return { error: result.error };

  revalidatePath("/");
  revalidatePath("/reviews");
  revalidatePath(`/reviews/${id}`);
  return {};
}
