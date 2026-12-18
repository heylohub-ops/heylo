import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { AuthCard, AuthFormsSkeleton } from "@/features/auth/components/auth-card";
import { ForgotPasswordForm } from "@/features/auth/components/forgot-password-form";
import { safeNext } from "@/features/auth/redirect";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Reset password | HEYLO" };

export default function ForgotPasswordPage({ searchParams }: PageProps<"/forgot-password">) {
  return (
    <AuthCard
      title="Reset your password"
      subtitle="We'll email you a one-time code to verify it's you, then you can pick a new password."
      footer={
        <p>
          Remembered your password?{" "}
          <Link href="/login" className="font-semibold text-brand hover:underline">
            Back to log in
          </Link>
        </p>
      }
    >
      <Suspense fallback={<AuthFormsSkeleton fields={1} />}>
        <ForgotPasswordContent searchParams={searchParams} />
      </Suspense>
    </AuthCard>
  );
}

async function ForgotPasswordContent({ searchParams }: Pick<PageProps<"/forgot-password">, "searchParams">) {
  const { next, step } = await searchParams;
  const nextPath = safeNext(Array.isArray(next) ? next[0] : next);
  const requestedStep = Array.isArray(step) ? step[0] : step;

  let initialStep: "email" | "reset" = "email";
  if (requestedStep === "reset") {
    const supabase = await createClient();
    const { data } = await supabase.auth.getClaims();
    if (data?.claims?.sub) initialStep = "reset";
  }

  return <ForgotPasswordForm next={nextPath} initialStep={initialStep} />;
}
