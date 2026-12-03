import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { AuthCard, AuthFormsSkeleton } from "@/features/auth/components/auth-card";
import { AuthLegalNote } from "@/features/auth/components/auth-legal-note";
import { SignInOptions } from "@/features/auth/components/sign-in-options";
import { safeNext } from "@/features/auth/redirect";

export const metadata: Metadata = { title: "Sign up | HEYLO" };

export default function SignupPage({ searchParams }: PageProps<"/signup">) {
  return (
    <AuthCard
      title="Create your account"
      subtitle="Book personalised videos from the stars you love."
      footer={
        <>
          <p>
            Already have an account?{" "}
            <Link href="/login" className="font-semibold text-brand hover:underline">
              Log in
            </Link>
          </p>
          <p>
            Are you a star?{" "}
            <Link href="/join" className="font-semibold text-brand hover:underline">
              Join as a creator →
            </Link>
          </p>
          <AuthLegalNote mode="signup" />
        </>
      }
    >
      <Suspense fallback={<AuthFormsSkeleton fields={3} />}>
        <SignupOptions searchParams={searchParams} />
      </Suspense>
    </AuthCard>
  );
}

async function SignupOptions({ searchParams }: Pick<PageProps<"/signup">, "searchParams">) {
  const { next } = await searchParams;
  return <SignInOptions mode="signup" next={safeNext(Array.isArray(next) ? next[0] : next)} />;
}
