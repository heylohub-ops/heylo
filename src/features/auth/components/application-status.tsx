import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  ExternalLink,
  Home,
  LifeBuoy,
  ShieldAlert,
  Sparkles,
  Tag,
  UserRound,
} from "lucide-react";
import { buttonClass } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { TalentApplication } from "../queries";

type ToneKey = "approved" | "rejected" | "suspended" | "pending";

const TONE_STYLES: Record<
  ToneKey,
  {
    headerBg: string;
    orb: string;
    pill: string;
    dot: string;
    iconBox: string;
  }
> = {
  approved: {
    headerBg: "from-emerald-500/15 via-brand/10 to-surface",
    orb: "bg-emerald-500/20",
    pill: "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
    dot: "bg-emerald-500",
    iconBox: "from-emerald-500 to-teal-500 text-white shadow-emerald-500/25",
  },
  rejected: {
    headerBg: "from-rose-500/15 via-red-500/5 to-surface",
    orb: "bg-rose-500/20",
    pill: "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300",
    dot: "bg-rose-500",
    iconBox: "from-rose-500 to-red-600 text-white shadow-rose-500/25",
  },
  suspended: {
    headerBg: "from-amber-500/18 via-orange-500/10 to-surface",
    orb: "bg-amber-500/25",
    pill: "border-amber-500/40 bg-amber-500/15 text-amber-800 dark:text-amber-300",
    dot: "bg-amber-500",
    iconBox: "from-amber-500 to-orange-500 text-white shadow-amber-500/25",
  },
  pending: {
    headerBg: "from-brand/15 via-sky-500/10 to-surface",
    orb: "bg-brand/20",
    pill: "border-brand/30 bg-brand-soft text-brand",
    dot: "bg-brand",
    iconBox: "from-brand to-indigo-500 text-white shadow-brand/25",
  },
};

function StatusFrame({
  tone,
  badge,
  title,
  subtitle,
  icon: Icon,
  children,
}: {
  tone: ToneKey;
  badge: string;
  title: string;
  subtitle: React.ReactNode;
  icon: React.ComponentType<{ className?: string }>;
  children: React.ReactNode;
}) {
  const s = TONE_STYLES[tone];
  return (
    <div className="w-full max-w-xl overflow-hidden rounded-3xl border border-border bg-surface shadow-[0_24px_70px_-30px_rgba(15,23,42,0.45)]">
      <div className={cn("relative overflow-hidden border-b border-border bg-gradient-to-br px-6 py-7 sm:px-8", s.headerBg)}>
        <div aria-hidden className={cn("pointer-events-none absolute -right-12 -top-12 size-44 rounded-full blur-3xl", s.orb)} />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-4">
            <span className={cn("grid size-13 shrink-0 place-items-center rounded-2xl bg-gradient-to-br shadow-lg", s.iconBox)}>
              <Icon className="size-6" aria-hidden />
            </span>
            <div className="min-w-0">
              <span className={cn("inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold", s.pill)}>
                <span className={cn("size-1.5 rounded-full", s.dot, tone === "pending" && "animate-pulse")} />
                {badge}
              </span>
              <h1 className="mt-2.5 text-2xl font-extrabold tracking-tight text-fg sm:text-[1.75rem]">{title}</h1>
              <p className="mt-1.5 text-sm leading-relaxed text-muted">{subtitle}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="p-6 sm:p-8">{children}</div>
    </div>
  );
}

export function ApplicationStatus({
  application,
  email,
}: {
  application: TalentApplication;
  email: string | null;
}) {
  if (application.status === "approved") {
    const steps = [
      {
        icon: UserRound,
        title: "Polish your profile",
        desc: "Add your photo, bio and sample videos",
        href: "/studio/profile",
      },
      {
        icon: Tag,
        title: "Set your video pricing",
        desc: "Start from PKR 270 or offer free shout-outs",
        href: "/studio/services",
      },
      {
        icon: Sparkles,
        title: "Share your HEYLO link",
        desc: "Go live and start receiving fan requests",
        href: `/t/${application.slug}`,
      },
    ];

    return (
      <StatusFrame
        tone="approved"
        badge="Approved creator"
        title={`Welcome to HEYLO, ${application.displayName}!`}
        subtitle="Your creator profile is approved. Complete your studio setup to start accepting fan requests."
        icon={CheckCircle2}
      >
        <div className="grid gap-2.5">
          {steps.map(({ icon: StepIcon, title, desc, href }, idx) => (
            <Link
              key={title}
              href={href}
              className="group flex items-center justify-between gap-3 rounded-2xl border border-border bg-surface-2/50 px-4 py-3 transition hover:border-brand/50 hover:bg-surface-2"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span className="grid size-8 shrink-0 place-items-center rounded-xl border border-border bg-surface text-xs font-bold text-brand">
                  {idx + 1}
                </span>
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 text-sm font-semibold text-fg">
                    <StepIcon className="size-3.5 text-brand" aria-hidden />
                    {title}
                  </p>
                  <p className="truncate text-xs text-muted">{desc}</p>
                </div>
              </div>
              <ArrowRight className="size-4 shrink-0 text-muted transition group-hover:translate-x-0.5 group-hover:text-brand" aria-hidden />
            </Link>
          ))}
        </div>

        <div className="mt-6 grid gap-2.5 sm:grid-cols-2">
          <Link href="/studio" className={buttonClass("primary", "w-full gap-2")}>
            Open Creator Studio
            <ArrowRight className="size-4" aria-hidden />
          </Link>
          <Link href={`/t/${application.slug}`} className={buttonClass("outline", "w-full gap-2")}>
            View public page
            <ExternalLink className="size-4" aria-hidden />
          </Link>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4 text-xs text-muted">
          <span>Questions setting up your studio?</span>
          <Link
            href="/help?topic=creator-onboarding"
            className="inline-flex items-center gap-1.5 font-semibold text-brand hover:underline"
          >
            <LifeBuoy className="size-3.5" aria-hidden />
            Contact HEYLO Support
          </Link>
        </div>
      </StatusFrame>
    );
  }

  if (application.status === "rejected") {
    return (
      <StatusFrame
        tone="rejected"
        badge="Not approved"
        title="We couldn't approve this application"
        subtitle={`Thanks for applying, ${application.displayName}. Your creator profile wasn't approved during verification.`}
        icon={ShieldAlert}
      >
        <div className="rounded-2xl border border-border bg-surface-2/50 p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted">What usually causes this</p>
          <ul className="mt-2.5 space-y-2 text-sm text-fg/90">
            <li className="flex items-start gap-2">
              <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-rose-500" />
              The social link didn&apos;t clearly match your stage name or public presence.
            </li>
            <li className="flex items-start gap-2">
              <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-rose-500" />
              We couldn&apos;t verify ownership of the linked account yet.
            </li>
          </ul>
        </div>

        <div className="mt-6 grid gap-2.5">
          <Link href="/help?topic=rejected-application" className={buttonClass("primary", "w-full gap-2")}>
            <LifeBuoy className="size-4" aria-hidden />
            Contact HEYLO Support to appeal
          </Link>
          <div className="grid gap-2.5 sm:grid-cols-2">
            <Link href="/" className={buttonClass("outline", "w-full gap-2")}>
              <Home className="size-4" aria-hidden />
              Back to home
            </Link>
            <Link href="/browse" className={buttonClass("outline", "w-full gap-2")}>
              Browse stars
              <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
        </div>
      </StatusFrame>
    );
  }

  if (application.status === "suspended") {
    return (
      <StatusFrame
        tone="suspended"
        badge="Account on hold"
        title="Your creator account is suspended"
        subtitle={`Hi ${application.displayName}, your creator profile is currently paused and hidden from fans while under review.`}
        icon={AlertTriangle}
      >
        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-4 text-sm leading-relaxed text-fg/90">
          Don&apos;t worry — reach out to our team directly below with your account email
          {email ? (
            <>
              {" "}
              (<span className="font-semibold">{email}</span>)
            </>
          ) : null}{" "}
          so we can review what happened and help reinstate your profile.
        </div>

        <div className="mt-6 grid gap-2.5">
          <Link href="/help?topic=suspended-account" className={buttonClass("primary", "w-full gap-2")}>
            <LifeBuoy className="size-4" aria-hidden />
            Contact Support to resolve
          </Link>
          <div className="grid gap-2.5 sm:grid-cols-2">
            <Link href="/orders" className={buttonClass("outline", "w-full")}>
              My orders
            </Link>
            <Link href="/" className={buttonClass("outline", "w-full gap-2")}>
              <Home className="size-4" aria-hidden />
              Back to home
            </Link>
          </div>
        </div>
      </StatusFrame>
    );
  }

  return (
    <StatusFrame
      tone="pending"
      badge="Under review"
      title="Application received"
      subtitle={
        <>
          Thanks, <span className="font-semibold text-fg">{application.displayName}</span>! Our team is verifying your
          profile.
          {email ? (
            <>
              {" "}
              We&apos;ll email <span className="font-medium text-fg">{email}</span> as soon as it&apos;s approved.
            </>
          ) : null}
        </>
      }
      icon={Clock}
    >
      <ol className="grid gap-2.5 text-sm">
        <li className="flex items-center gap-3 rounded-xl border border-emerald-500/25 bg-emerald-500/5 px-4 py-2.5 text-fg">
          <CheckCircle2 className="size-4 shrink-0 text-emerald-500" aria-hidden />
          <span className="font-medium">Application submitted</span>
        </li>
        <li className="flex items-center gap-3 rounded-xl border border-brand/30 bg-brand-soft/40 px-4 py-2.5 text-fg">
          <Clock className="size-4 shrink-0 text-brand" aria-hidden />
          <span className="font-medium">Verification by HEYLO team (in progress)</span>
        </li>
        <li className="flex items-center gap-3 rounded-xl border border-border bg-surface-2/40 px-4 py-2.5 text-muted">
          <Sparkles className="size-4 shrink-0" aria-hidden />
          <span>Unlock Creator Studio &amp; go live</span>
        </li>
      </ol>

      <div className="mt-6 grid gap-2.5 sm:grid-cols-2">
        <Link href="/help?topic=application-review" className={buttonClass("outline", "w-full gap-2")}>
          <LifeBuoy className="size-4" aria-hidden />
          Contact Support
        </Link>
        <Link href="/browse" className={buttonClass("primary", "w-full gap-2")}>
          Explore HEYLO
          <ArrowRight className="size-4" aria-hidden />
        </Link>
      </div>
    </StatusFrame>
  );
}
