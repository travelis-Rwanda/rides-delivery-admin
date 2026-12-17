"use server";

import { requireAdmin } from "@/lib/auth";
import { changeMyPassword } from "@/lib/data/api";

export type PasswordState = { error?: string; done?: boolean };

export async function changePasswordAction(
  _previous: PasswordState,
  formData: FormData,
): Promise<PasswordState> {
  await requireAdmin();
  const result = await changeMyPassword(
    String(formData.get("current") ?? ""),
    String(formData.get("next") ?? ""),
    String(formData.get("confirm") ?? ""),
  );
  return result.ok ? { done: true } : { error: result.error };
}
