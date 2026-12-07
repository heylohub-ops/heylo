import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  CreditCard,
  LayoutDashboard,
  LifeBuoy,
  Lock,
  Package,
  Palette,
  Settings2,
  ShieldCheck,
  Sparkles,
  Tag,
  UserRound,
} from "lucide-react";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { Container } from "@/components/shared/container";
import { EmptyState, Panel, formatDate } from "@/components/shared/dashboard-ui";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { buttonClass } from "@/components/ui/button";
import { SignOutButton } from "@/features/auth/components/sign-out-button";
import { PasswordSettingsForm, ProfileSettingsForm, SupportTicketForm } from "@/features/settings/components/settings-panels";
import { getAccountSettings } from "@/features/settings/queries";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Settings | HEYLO",
  description: "Manage your HEYLO profile, security, appearance and support preferences.",
  robots: { index: false, follow: false },
};

const ROLE_META = {
  customer: { label: "Fan account", badge: "bg-surface-2 text-fg border-border" },
  talent: { label: "Creator account", badge: "border-brand/30 bg-brand-soft text-brand" },
  admin: { label: "Admin account", badge: "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400" },
} as const;

const TICKET_STATUS_LABEL = {
  open: "Open",
  pending: "In progress",
  resolved: "Resolved",
  closed: "Closed",
} as const;

export default function SettingsPage() {
  return (
    <Suspense fallback={<SettingsSkeleton />}>
      <SettingsContent />
    </Suspense>
  );
}

async function SettingsContent() {
  const { profile, talent, tickets, bookingOptions } = await getAccountSettings();
  const roleMeta = ROLE_META[profile.role];

  return (
    <>
      <section className="relative overflow-hidden border-b border-border/60 bg-surface-2/40">
        <div aria-hidden className="pointer-events-none absolute -left-24 -top-20 size-72 rounded-full bg-brand/15 blur-3xl" />
        <div aria-hidden className="pointer-events-none absolute -right-16 bottom-0 size-64 rounded-full bg-accent/10 blur-3xl" />

        <Container className="relative py-8 sm:py-12">
          <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Settings" }]} />

          <div className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <span className={cn("inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold", roleMeta.badge)}>
                  {profile.role === "admin" ? <ShieldCheck className="size-3.5" aria-hidden /> : <UserRound className="size-3.5" aria-hidden />}
                  {roleMeta.label}
                </span>
                {profile.createdAt && <span className="text-xs text-muted">Member since {formatDate(profile.createdAt)}</span>}
              </div>
              <h1 className="text-3xl font-extrabold tracking-tight text-fg sm:text-4xl">
                Account <span className="text-gradient">settings</span>
              </h1>
              <p className="mt-2 max-w-xl text-sm text-muted sm:text-base">
                Update your profile details, security credentials, appearance and support requests across HEYLO.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Link href="/orders" className={buttonClass("outline")}>
                <Package className="size-4" aria-hidden />
                My orders
              </Link>
              {profile.role === "talent" && (
                <Link href="/studio" className={buttonClass("primary")}>
                  <LayoutDashboard className="size-4" aria-hidden />
                  Open Studio
                </Link>
              )}
              {profile.role === "admin" && (
                <Link href="/admin" className={buttonClass("primary")}>
                  <ShieldCheck className="size-4" aria-hidden />
                  Open Admin
                </Link>
              )}
            </div>
          </div>
        </Container>
      </section>

      <section className="py-8 sm:py-10">
        <Container>
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
            <div className="grid gap-6">
              <Panel title="Profile details" action={<UserRound className="size-4 text-muted" aria-hidden />}>
                <ProfileSettingsForm profile={profile} />
              </Panel>

              <Panel title="Password & security" action={<Lock className="size-4 text-muted" aria-hidden />}>
                <p className="mb-4 text-sm text-muted">
                  Set or update your password. If you signed in with Google, setting a password also lets you sign in with email.
                </p>
                <PasswordSettingsForm />
              </Panel>

              <Panel title="Need help?" action={<LifeBuoy className="size-4 text-muted" aria-hidden />}>
                <p className="mb-4 text-sm text-muted">
                  Send a message directly to the HEYLO support team.
                </p>
                <SupportTicketForm bookings={bookingOptions} />

                {tickets.length > 0 && (
                  <div className="mt-6 border-t border-border pt-4">
                    <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-muted">Your recent tickets</h3>
                    <ul className="divide-y divide-border">
                      {tickets.map((t) => (
                        <li key={t.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                          <span className="min-w-0 truncate text-fg">{t.subject}</span>
                          <span className="shrink-0 text-xs text-muted">
                            {TICKET_STATUS_LABEL[t.status]} · {formatDate(t.createdAt)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </Panel>
            </div>

            <aside className="grid content-start gap-6">
              <Panel title="Appearance" action={<Palette className="size-4 text-muted" aria-hidden />}>
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium text-fg">Color theme</p>
                    <p className="text-xs text-muted">Switch between light and dark mode.</p>
                  </div>
                  <ThemeToggle className="size-10 border border-border bg-surface-2" />
                </div>
              </Panel>

              {profile.role === "talent" && (
                <Panel title="Creator workspace" action={<Sparkles className="size-4 text-brand" aria-hidden />}>
                  {talent && (
                    <div className="mb-4 rounded-xl border border-border bg-surface-2/60 p-3">
                      <div className="flex items-center justify-between gap-2">
                        <p className="flex items-center gap-1.5 text-sm font-semibold text-fg">
                          {talent.displayName}
                          {talent.isVerified && <BadgeCheck className="size-4 text-brand" aria-label="Verified" />}
                        </p>
                        <span className="rounded-full border border-border px-2 py-0.5 text-[11px] font-medium text-muted">
                          {talent.acceptingRequests ? "Accepting requests" : "Paused"}
                        </span>
                      </div>
                      <Link href={`/t/${talent.slug}`} className="mt-1 inline-block text-xs font-medium text-brand hover:underline">
                        View public page →
                      </Link>
                    </div>
                  )}
                  <ul className="grid gap-2 text-sm">
                    <QuickLink href="/studio/profile" icon={UserRound} label="Creator bio & sample videos" />
                    <QuickLink href="/studio/services" icon={Tag} label="Pricing, turnaround & coupons" />
                    <QuickLink href="/studio/earnings" icon={CreditCard} label="Payout methods & withdrawals" />
                    <QuickLink href="/studio/requests" icon={Package} label="Incoming fan requests" />
                  </ul>
                </Panel>
              )}

              {profile.role === "admin" && (
                <Panel title="Platform administration" action={<Settings2 className="size-4 text-brand" aria-hidden />}>
                  <ul className="grid gap-2 text-sm">
                    <QuickLink href="/admin" icon={LayoutDashboard} label="Admin overview" />
                    <QuickLink href="/admin/settings" icon={Settings2} label="Commission & SLA settings" />
                    <QuickLink href="/admin/bookings" icon={Package} label="Bookings & orders queue" />
                    <QuickLink href="/admin/payouts" icon={CreditCard} label="Payments & creator payouts" />
                  </ul>
                </Panel>
              )}

              {profile.role === "customer" && (
                <Panel title="Quick links" action={<Sparkles className="size-4 text-brand" aria-hidden />}>
                  <ul className="grid gap-2 text-sm">
                    <QuickLink href="/orders" icon={Package} label="My orders & deliveries" />
                    <QuickLink href="/saved" icon={Sparkles} label="Saved stars" />
                    <QuickLink href="/join/apply" icon={BadgeCheck} label="Apply to become a HEYLO star" />
                  </ul>
                </Panel>
              )}

              <Panel title="Session">
                <p className="mb-3 text-xs text-muted">
                  Signed in as <span className="font-medium text-fg">{profile.email ?? "your account"}</span>.
                </p>
                <SignOutButton className={buttonClass("outline", "w-full justify-center gap-2")} />
              </Panel>
            </aside>
          </div>

          {!profile.email && (
            <div className="mt-6">
              <EmptyState title="Incomplete profile">Contact support if your email does not appear above.</EmptyState>
            </div>
          )}
        </Container>
      </section>
    </>
  );
}

function QuickLink({
  href,
  icon: Icon,
  label,
}: {
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  label: string;
}) {
  return (
    <li>
      <Link
        href={href}
        className="flex items-center justify-between gap-2 rounded-lg border border-border bg-surface-2/50 px-3 py-2 text-fg transition hover:border-brand/50 hover:bg-surface-2"
      >
        <span className="flex items-center gap-2 min-w-0 truncate font-medium">
          <Icon className="size-4 shrink-0 text-muted" aria-hidden />
          <span className="truncate">{label}</span>
        </span>
        <ArrowRight className="size-3.5 shrink-0 text-muted" aria-hidden />
      </Link>
    </li>
  );
}

function SettingsSkeleton() {
  return (
    <Container className="py-10">
      <div className="h-8 w-52 animate-pulse rounded-md bg-surface-2" />
      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="space-y-6">
          <div className="h-72 animate-pulse rounded-2xl border border-border bg-surface" />
          <div className="h-56 animate-pulse rounded-2xl border border-border bg-surface" />
        </div>
        <div className="space-y-6">
          <div className="h-32 animate-pulse rounded-2xl border border-border bg-surface" />
          <div className="h-48 animate-pulse rounded-2xl border border-border bg-surface" />
        </div>
      </div>
    </Container>
  );
}
