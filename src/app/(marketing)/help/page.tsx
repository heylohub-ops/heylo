import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ChevronDown, LifeBuoy, Mail, MessageSquareText, ShieldCheck } from "lucide-react";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { Container } from "@/components/shared/container";
import { Panel, formatDate } from "@/components/shared/dashboard-ui";
import { buttonClass } from "@/components/ui/button";
import { legalConfig } from "@/config/legal";
import { getCurrentUser } from "@/features/auth/queries";
import { HelpTicketForm } from "@/features/help/components/help-ticket-form";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Help & Support | HEYLO",
  description: "Contact the HEYLO support team or browse answers for fans and creators.",
};

type HelpSearchParams = Promise<Record<string, string | string[] | undefined>>;

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

const TOPIC_SUBJECTS: Record<string, string> = {
  "rejected-application": "Appeal / question about my creator application",
  "suspended-account": "Help resolving my suspended creator account",
  "application-review": "Question about my creator application review",
  "creator-onboarding": "Help setting up my creator studio",
};

const FAQ = [
  {
    q: "Why wasn't my creator application approved?",
    a: "We verify that every social profile link matches the applicant and meets our community guidelines. Open a ticket with your official handle and our team will re-check it.",
  },
  {
    q: "How do I resolve a suspended creator account?",
    a: "Suspensions usually happen while our trust team verifies identity, missed deadlines, or payout details. Send us a ticket here so we can review your account with you.",
  },
  {
    q: "How long do fan orders and refunds take?",
    a: "First send an order request (no payment upfront). Once the creator accepts, pay via JazzCash, Easypaisa, or Bank Card and upload your Transaction ID and screenshot for admin verification. Creators deliver within 24h–96h (or 1hr for urgent requests) after payment approval. If a creator fails to deliver or our admin upholds a delivery report, we refund the full amount you paid.",
  },
  {
    q: "When can creators withdraw earnings?",
    a: "Once an order is marked completed, earnings move to your Studio balance and can be withdrawn via Bank transfer, JazzCash, easypaisa, NayaPay, or Raast.",
  },
] as const;

const STATUS_LABEL: Record<string, string> = {
  open: "Open",
  pending: "In progress",
  resolved: "Resolved",
  closed: "Closed",
};

export default function HelpPage({ searchParams }: { searchParams: HelpSearchParams }) {
  return (
    <Suspense fallback={<HelpSkeleton />}>
      <HelpContent searchParams={searchParams} />
    </Suspense>
  );
}

async function HelpContent({ searchParams }: { searchParams: HelpSearchParams }) {
  const [params, user] = await Promise.all([searchParams, getCurrentUser()]);
  const topic = one(params.topic);
  const defaultSubject = TOPIC_SUBJECTS[topic] ?? "";

  let tickets: { id: string; subject: string; status: string; created_at: string }[] = [];
  if (user) {
    const supabase = await createClient();
    const { data } = await supabase
      .from("support_tickets")
      .select("id, subject, status, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(10);
    tickets = (data ?? []) as typeof tickets;
  }

  return (
    <>
      <section className="relative overflow-hidden border-b border-border/60 bg-surface-2/40">
        <div
          aria-hidden
          className="pointer-events-none absolute -left-24 -top-20 size-72 rounded-full bg-brand/15 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -right-16 bottom-0 size-64 rounded-full bg-accent/10 blur-3xl"
        />

        <Container className="relative py-8 sm:py-12">
          <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Help & support" }]} />

          <div className="mt-5 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1 text-xs font-semibold text-muted">
                <LifeBuoy className="size-3.5 text-brand" aria-hidden />
                HEYLO Support Center
              </div>
              <h1 className="text-3xl font-extrabold tracking-tight text-fg sm:text-5xl">
                How can we <span className="text-gradient">help?</span>
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
                Need help with an order, creator application, account status or payout? Reach our team directly below.
              </p>
            </div>

            {user?.role === "talent" && (
              <Link href="/studio" className={buttonClass("outline", "shrink-0")}>
                Back to Studio
                <ArrowRight className="size-4" aria-hidden />
              </Link>
            )}
          </div>
        </Container>
      </section>

      <section className="py-8 sm:py-12">
        <Container>
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
            <div className="grid min-w-0 gap-6">
              <Panel
                title="Contact HEYLO support"
                action={<MessageSquareText className="size-4 text-brand" aria-hidden />}
              >
                {user ? (
                  <HelpTicketForm defaultSubject={defaultSubject} />
                ) : (
                  <div className="grid gap-4 rounded-xl border border-border bg-surface-2/50 p-5">
                    <p className="text-sm leading-relaxed text-fg">
                      Sign in to open a tracked support ticket linked to your HEYLO account, or email us directly.
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <Link
                        href={topic ? `/login?next=${encodeURIComponent(`/help?topic=${topic}`)}` : "/login?next=/help"}
                        className={buttonClass("primary")}
                      >
                        Sign in to message support
                        <ArrowRight className="size-4" aria-hidden />
                      </Link>
                      <a href={`mailto:${legalConfig.supportEmail}`} className={buttonClass("outline", "gap-2")}>
                        <Mail className="size-4" aria-hidden />
                        {legalConfig.supportEmail}
                      </a>
                    </div>
                  </div>
                )}
              </Panel>

              {tickets.length > 0 && (
                <Panel title="Your recent tickets">
                  <ul className="divide-y divide-border">
                    {tickets.map((t) => (
                      <li key={t.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                        <span className="min-w-0 truncate font-medium text-fg">{t.subject}</span>
                        <span className="shrink-0 text-xs text-muted">
                          {STATUS_LABEL[t.status] ?? t.status} · {formatDate(t.created_at)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </Panel>
              )}
            </div>

            <aside className="grid gap-6">
              <Panel title="Quick answers" action={<ShieldCheck className="size-4 text-muted" aria-hidden />}>
                <div className="grid gap-2">
                  {FAQ.map((f) => (
                    <details
                      key={f.q}
                      className="group rounded-xl border border-border bg-surface-2/60 px-3.5 py-2.5 open:bg-surface"
                    >
                      <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-xs font-semibold text-fg sm:text-sm">
                        {f.q}
                        <ChevronDown
                          className="size-4 shrink-0 text-muted transition group-open:rotate-180"
                          aria-hidden
                        />
                      </summary>
                      <p className="mt-2 text-xs leading-relaxed text-muted">{f.a}</p>
                    </details>
                  ))}
                </div>
              </Panel>

              <Panel title="Useful links">
                <div className="grid gap-2 text-sm">
                  <Link href="/join/apply" className="font-medium text-brand hover:underline">
                    Creator application status →
                  </Link>
                  <Link href="/orders" className="font-medium text-brand hover:underline">
                    My orders →
                  </Link>
                  <Link href="/refunds" className="font-medium text-brand hover:underline">
                    Refund policy →
                  </Link>
                </div>
              </Panel>
            </aside>
          </div>
        </Container>
      </section>
    </>
  );
}

function HelpSkeleton() {
  return (
    <Container className="py-10">
      <div className="h-9 w-56 animate-pulse rounded-md bg-surface-2" />
      <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="h-80 animate-pulse rounded-2xl border border-border bg-surface" />
        <div className="h-64 animate-pulse rounded-2xl border border-border bg-surface" />
      </div>
    </Container>
  );
}
