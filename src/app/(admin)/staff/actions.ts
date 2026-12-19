"use server";

import { revalidatePath } from "next/cache";

import { requireAdmin } from "@/lib/auth";
import {
  changeStaffRole,
  createStaffAccount,
  setStaffActive,
} from "@/lib/data/api";

export type StaffState = { error?: string; done?: boolean };

const refresh = () => {
  revalidatePath("/staff");
  revalidatePath("/audit");
};

// Each action checks the signed-in person again, and the data layer checks that
// their role may manage staff.
export async function createStaffAction(
  _previous: StaffState,
  formData: FormData,
): Promise<StaffState> {
  await requireAdmin();
  const result = await createStaffAccount({
    name: String(formData.get("name") ?? ""),
    email: String(formData.get("email") ?? ""),
    role: String(formData.get("role") ?? ""),
    password: String(formData.get("password") ?? ""),
  });
  if (!result.ok) return { error: result.error };
  refresh();
  return { done: true };
}

export async function changeRoleAction(
  _previous: StaffState,
  formData: FormData,
): Promise<StaffState> {
  await requireAdmin();
  const result = await changeStaffRole(
    String(formData.get("id") ?? ""),
    String(formData.get("role") ?? ""),
  );
  if (!result.ok) return { error: result.error };
  refresh();
  return {};
}

export async function setActiveAction(
  _previous: StaffState,
  formData: FormData,
): Promise<StaffState> {
  await requireAdmin();
  const result = await setStaffActive(
    String(formData.get("id") ?? ""),
    formData.get("active") === "true",
  );
  if (!result.ok) return { error: result.error };
  refresh();
  return {};
}
