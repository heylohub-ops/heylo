import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { AuthCard, AuthFormsSkeleton } from "@/features/auth/components/auth-card";
import { AuthLegalNote } from "@/features/auth/components/auth-legal-note";
import { SignInOptions } from "@/features/auth/components/sign-in-options";
import { safeNext } from "@/features/auth/redirect";

export const metadata: Metadata = { title: "Log in | HEYLO" };

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <AuthCard
      title="Welcome back"
      subtitle="Log in to book stars and track your videos."
      footer={
        <>
          <p>
            New to HEYLO?{" "}
            <Link href="/signup" className="font-semibold text-brand hover:underline">
              Create an account
            </Link>
          </p>
          <AuthLegalNote mode="login" />
        </>
      }
    >
      {/* searchParams is request data, so only this part waits; the card is in the static shell. */}
      <Suspense fallback={<AuthFormsSkeleton />}>
        <LoginOptions searchParams={searchParams} />
      </Suspense>
    </AuthCard>
  );
}

async function LoginOptions({ searchParams }: Pick<PageProps<"/login">, "searchParams">) {
  const { next, error } = await searchParams;
  return (
    <SignInOptions
      mode="login"
      next={safeNext(Array.isArray(next) ? next[0] : next)}
      error={Array.isArray(error) ? error[0] : error}
    />
  );
}
