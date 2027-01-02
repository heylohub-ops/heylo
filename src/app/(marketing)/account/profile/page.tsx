import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  CreditCard,
  LayoutDashboard,
  Lock,
  Package,
  Palette,
  Settings2,
  ShieldCheck,
  Sparkles,
  Tag,
  UserRound,
} from "lucide-react";
import { Panel, formatDate } from "@/components/shared/dashboard-ui";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { buttonClass } from "@/components/ui/button";
import { SignOutButton } from "@/features/auth/components/sign-out-button";
import { PasswordSettingsForm, ProfileSettingsForm } from "@/features/settings/components/settings-panels";
import { getAccountSettings } from "@/features/settings/queries";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Profile | HEYLO",
  description: "Manage your HEYLO profile, password and appearance.",
  robots: { index: false, follow: false },
};

const ROLE_META = {
  customer: { label: "Fan account", badge: "border-white/30 bg-white/15 text-white" },
  talent: { label: "Creator account", badge: "border-white/30 bg-white/15 text-white" },
  admin: { label: "Admin account", badge: "border-emerald-300/40 bg-emerald-400/20 text-white" },
} as const;

export default async function ProfilePage() {
  const { profile, talent } = await getAccountSettings();
  const roleMeta = ROLE_META[profile.role];
  const name = profile.fullName ?? profile.email ?? "Your profile";
  const initials = name.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();

  return (
    <>
      <section className="relative isolate mb-7 overflow-hidden rounded-3xl bg-gradient-to-br from-sky-400 to-cyan-500 p-5 text-white shadow-lg sm:p-7">
        <UserRound className="pointer-events-none absolute -right-4 -top-4 -z-10 size-44 -rotate-12 text-white/15" />
        <div className="flex flex-col items-start gap-4 sm:flex-row sm:flex-wrap sm:items-center sm:gap-5">
          {profile.avatarUrl ? (
            <Image src={profile.avatarUrl} alt="" width={72} height={72} className="size-16 shrink-0 rounded-full object-cover ring-4 ring-white/30 sm:size-[72px]" />
          ) : (
            <span className="grid size-16 shrink-0 place-items-center rounded-full bg-white/20 text-xl font-semibold ring-4 ring-white/30 sm:size-[72px] sm:text-2xl">{initials}</span>
          )}
          <div className="w-full min-w-0 sm:w-auto sm:flex-1">
            <h1 className="truncate text-xl font-semibold leading-tight tracking-tight sm:text-2xl">{name}</h1>
            {profile.email && <p className="mt-0.5 truncate text-sm text-white/85">{profile.email}</p>}
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <span className={cn("inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold", roleMeta.badge)}>
                {profile.role === "admin" ? <ShieldCheck className="size-3.5" aria-hidden /> : <UserRound className="size-3.5" aria-hidden />}
                {roleMeta.label}
              </span>
              {profile.createdAt && <span className="text-xs text-white/80">Member since {formatDate(profile.createdAt)}</span>}
            </div>
          </div>
          {profile.role === "talent" && (
            <Link href="/studio" className={buttonClass("outline", "h-9 w-full justify-center gap-1.5 border-white/30 bg-white/10 px-3 text-xs text-white hover:bg-white/20 sm:w-auto")}>
              <LayoutDashboard className="size-3.5" aria-hidden /> Open Studio
            </Link>
          )}
          {profile.role === "admin" && (
            <Link href="/admin" className={buttonClass("outline", "h-9 w-full justify-center gap-1.5 border-white/30 bg-white/10 px-3 text-xs text-white hover:bg-white/20 sm:w-auto")}>
              <ShieldCheck className="size-3.5" aria-hidden /> Open Admin
            </Link>
          )}
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="grid min-w-0 content-start gap-6">
          <Panel title="Profile details" action={<UserRound className="size-4 text-muted" aria-hidden />}>
            <ProfileSettingsForm profile={profile} />
          </Panel>

          <Panel title="Password & security" action={<Lock className="size-4 text-muted" aria-hidden />}>
            <p className="mb-4 text-sm text-muted">
              Set or update your password. If you signed in with Google, setting a password also lets you sign in with email.
            </p>
            <PasswordSettingsForm />
          </Panel>
        </div>

        <aside className="grid min-w-0 content-start gap-6">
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
            <Panel title="Are you a creator?" action={<BadgeCheck className="size-4 text-brand" aria-hidden />}>
              <p className="mb-3 text-sm text-muted">Join HEYLO as a star and get paid for personalised videos.</p>
              <ul className="grid gap-2 text-sm">
                <QuickLink href="/join/apply" icon={Sparkles} label="Apply to become a HEYLO star" />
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
    </>
  );
}

function QuickLink({ href, icon: Icon, label }: { href: string; icon: React.ComponentType<{ className?: string }>; label: string }) {
  return (
    <li>
      <Link
        href={href}
        className="flex items-center justify-between gap-2 rounded-lg border border-border bg-surface-2/50 px-3 py-2 text-fg transition hover:border-brand/50 hover:bg-surface-2"
      >
        <span className="flex min-w-0 items-center gap-2 truncate font-medium">
          <Icon className="size-4 shrink-0 text-muted" aria-hidden />
          <span className="truncate">{label}</span>
        </span>
        <ArrowRight className="size-3.5 shrink-0 text-muted" aria-hidden />
      </Link>
    </li>
  );
}
