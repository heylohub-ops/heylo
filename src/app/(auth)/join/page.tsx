import type { Metadata } from "next";
import Link from "next/link";
import { AuthCard } from "@/features/auth/components/auth-card";
import { AuthLegalNote } from "@/features/auth/components/auth-legal-note";
import { SignInOptions } from "@/features/auth/components/sign-in-options";

export const metadata: Metadata = { title: "Join as a star | HEYLO" };

// Fully static: proxy.ts sends signed-in visitors straight to /join/apply.
export default function JoinPage() {
  return (
    <AuthCard
      title="Join HEYLO as a star"
      subtitle="Create your account, then tell us a little about yourself. Our team reviews every application before your profile goes live."
      footer={
        <>
          <p>
            Already have an account?{" "}
            <Link href="/login?next=/join/apply" className="font-semibold text-brand hover:underline">
              Log in to apply
            </Link>
          </p>
          <AuthLegalNote mode="signup" />
        </>
      }
    >
      <SignInOptions mode="signup" next="/join/apply" />
    </AuthCard>
  );
}
