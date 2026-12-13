import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ApplicationStatus } from "@/features/auth/components/application-status";
import { AuthCard, AuthFormsSkeleton } from "@/features/auth/components/auth-card";
import { TalentApplicationForm } from "@/features/auth/components/talent-application-form";
import {
  getActiveCategories,
  getMyTalentApplication,
  requireUser,
} from "@/features/auth/queries";

export const metadata: Metadata = { title: "Creator application | HEYLO" };

export default function ApplyPage() {
  return (
    <Suspense
      fallback={
        <AuthCard title="Tell us about you" className="max-w-lg">
          <AuthFormsSkeleton fields={4} />
        </AuthCard>
      }
    >
      <ApplyContent />
    </Suspense>
  );
}

async function ApplyContent() {
  const user = await requireUser("/join/apply");
  if (user.role === "admin") redirect("/admin");
  const [application, categories] = await Promise.all([getMyTalentApplication(user.id), getActiveCategories()]);

  if (application) return <ApplicationStatus application={application} email={user.email} />;

  return (
    <AuthCard
      title="Tell us about you"
      subtitle="This helps our team verify you. It takes about a minute."
      className="max-w-lg"
    >
      <TalentApplicationForm categories={categories} defaultName={user.fullName ?? undefined} />
    </AuthCard>
  );
}
