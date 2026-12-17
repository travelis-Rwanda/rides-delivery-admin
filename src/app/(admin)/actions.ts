"use server";

import { redirect } from "next/navigation";

import { endSession, getAdmin } from "@/lib/auth";
import { recordSignOut } from "@/lib/data/api";

export async function signOut() {
  const admin = await getAdmin();
  if (admin) await recordSignOut(admin);
  await endSession();
  redirect("/login");
}
