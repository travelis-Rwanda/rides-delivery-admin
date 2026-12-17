"use server";

import { redirect } from "next/navigation";

import { authenticate, signInConfigured, startSession } from "@/lib/auth";

export type SignInState = { error?: string };

export async function signIn(
  _previous: SignInState,
  formData: FormData,
): Promise<SignInState> {
  if (!signInConfigured())
    return { error: "Sign-in is not set up yet. Ask whoever runs this site." };

  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");
  if (!email.trim() || !password)
    return { error: "Enter your email and password." };

  // One message for every wrong answer, so it does not reveal which part was
  // wrong. Five wrong tries lock the email for 15 minutes.
  const result = await authenticate(email, password);
  if (!result.ok) return { error: result.error };

  await startSession(result.admin);
  redirect("/");
}
