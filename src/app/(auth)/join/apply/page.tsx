import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CheckCircle2, Clock, ShieldAlert } from "lucide-react";
import { buttonClass } from "@/components/ui/button";
import { AuthCard, AuthFormsSkeleton } from "@/features/auth/components/auth-card";
import { TalentApplicationForm } from "@/features/auth/components/talent-application-form";
import {
  getActiveCategories,
  getMyTalentApplication,
  requireUser,
  type TalentApplication,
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

function ApplicationStatus({ application, email }: { application: TalentApplication; email: string | null }) {
  if (application.status === "approved") {
    return (
      <AuthCard title="You're approved!" className="max-w-lg">
        <StatusIcon icon={CheckCircle2} />
        <p className="text-sm text-muted">
          Welcome to HEYLO, {application.displayName}. Set up your services and start taking requests.
        </p>
        <Link href="/studio" className={buttonClass("primary", "mt-6 w-full")}>
          Go to Studio
        </Link>
      </AuthCard>
    );
  }

  if (application.status === "rejected") {
    return (
      <AuthCard title="Application not approved" className="max-w-lg">
        <StatusIcon icon={ShieldAlert} />
        <p className="text-sm leading-relaxed text-muted">
          Thanks for applying, {application.displayName}. We couldn&apos;t approve your creator profile this time. If you
          think this is a mistake, please contact HEYLO support.
        </p>
        <Link href="/" className={buttonClass("outline", "mt-6 w-full")}>
          Back to home
        </Link>
      </AuthCard>
    );
  }

  if (application.status === "suspended") {
    return (
      <AuthCard title="Creator account on hold" className="max-w-lg">
        <StatusIcon icon={ShieldAlert} />
        <p className="text-sm text-muted">Your creator profile is currently suspended. Please contact HEYLO support.</p>
      </AuthCard>
    );
  }

  return (
    <AuthCard title="Application received" className="max-w-lg">
      <StatusIcon icon={Clock} />
      <p className="text-sm leading-relaxed text-muted">
        Thanks, {application.displayName}! Our team is reviewing your application.
        {email && (
          <>
            {" "}
            We&apos;ll email you at <span className="font-medium text-fg">{email}</span> once it&apos;s approved.
          </>
        )}
      </p>
      <Link href="/" className={buttonClass("outline", "mt-6 w-full")}>
        Back to home
      </Link>
    </AuthCard>
  );
}

function StatusIcon({ icon: Icon }: { icon: React.ComponentType<{ className?: string }> }) {
  return (
    <div className="mb-4 grid size-12 place-items-center rounded-full bg-brand-soft text-brand">
      <Icon className="size-6" />
    </div>
  );
}
