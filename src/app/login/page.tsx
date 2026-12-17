import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { BrandMark } from "@/components/brand";
import { getAdmin } from "@/lib/auth";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in" };

// Someone who is already signed in has no reason to see the form.
async function SkipIfSignedIn() {
  if (await getAdmin()) redirect("/");
  return null;
}

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <div className="w-full max-w-sm rounded-[20px] bg-card p-8">
        <div className="mb-6 flex flex-col items-center text-center">
          <BrandMark size={72} />
          <h1 className="mt-4 text-[27px] leading-9 font-medium tracking-[-0.7px]">
            Rides Admin
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Sign in to review registrations and monitor deliveries.
          </p>
        </div>
        <LoginForm />
        <Suspense>
          <SkipIfSignedIn />
        </Suspense>
      </div>
    </main>
  );
}
