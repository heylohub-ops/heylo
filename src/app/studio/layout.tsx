import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, Eye } from "lucide-react";
import { Container } from "@/components/shared/container";
import { DashboardSkeleton } from "@/components/shared/dashboard-ui";
import { ShaderBackdrop } from "@/components/shared/shader-backdrop";
import { Logo } from "@/components/shared/logo";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { focusRing } from "@/components/ui/button";
import { StudioNav } from "@/features/studio/components/studio-nav";
import { StudioNotifications } from "@/features/studio/components/studio-notifications";
import { LiveUpdates } from "@/features/studio/components/live-updates";

import { getMyNotifications, getNewRequestCount, requireTalent } from "@/features/studio/queries";

export const metadata: Metadata = {
  title: "Studio | HEYLO",
  robots: { index: false, follow: false },
};

export default function StudioLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="studio-bg flex flex-1 flex-col">
      <ShaderBackdrop className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[34rem] opacity-[0.28] [mask-image:linear-gradient(to_bottom,#000,transparent)] dark:opacity-[0.22]" />
      <header className="sticky top-0 z-40 border-b border-border bg-bg/90 backdrop-blur">
        <Container className="flex h-14 items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Logo className={focusRing} />
            <span className="rounded-md border border-border px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-muted">Studio</span>
          </div>
          <div className="flex items-center gap-1">
            <Suspense fallback={null}>
              <HeaderNotifications />
            </Suspense>
            <Link
              href="/"
              className={`inline-flex items-center gap-1 rounded-md px-2 py-1.5 text-sm text-muted transition hover:text-brand ${focusRing}`}
            >
              View site <ArrowUpRight className="size-3.5" aria-hidden />
            </Link>
            <ThemeToggle className="size-9" />
          </div>
        </Container>
      </header>

      <Container className="grid flex-1 grid-cols-1 gap-6 py-6 lg:grid-cols-[13.5rem_minmax(0,1fr)] lg:gap-10 lg:py-8">
        <aside className="min-w-0 lg:sticky lg:top-[4.5rem] lg:self-start">
          <StudioNav
            requestsBadge={
              <Suspense fallback={null}>
                <RequestsBadge />
              </Suspense>
            }
          />
        </aside>
        <main className="min-w-0">
          {/* The gate and the page render side by side, so the page's queries don't wait on the gate's. */}
          <Suspense fallback={<DashboardSkeleton />}>
            <StudioGate />
            {children}
          </Suspense>
        </main>
      </Container>
    </div>
  );
}

/** Redirects anyone who isn't an approved creator, and keeps pages live. Renders no UI of its own. */
async function StudioGate() {
  const talent = await requireTalent();
  return (
    <>
      <LiveUpdates talentId={talent.id} />
      {talent.id === "preview-talent" ? <PreviewBanner /> : null}
    </>
  );
}

function PreviewBanner() {
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm">
      <p className="flex items-center gap-2 font-medium text-amber-800 dark:text-amber-200">
        <Eye className="size-4 shrink-0" aria-hidden />
        Studio preview — you&apos;re viewing a demo creator account. Changes and forms won&apos;t be saved.
      </p>
      <a
        href={`/studio/preview/exit?next=/login`}
        className="shrink-0 rounded-md border border-amber-500/40 bg-surface px-3 py-1.5 text-xs font-semibold text-fg transition hover:border-amber-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
      >
        Exit preview
      </a>
    </div>
  );
}

async function RequestsBadge() {
  const talent = await requireTalent();
  const count = await getNewRequestCount(talent.id);
  if (!count) return null;
  return (
    <span className="grid min-w-5 place-items-center rounded-full bg-brand px-1.5 text-[11px] font-semibold leading-5 text-white tabular-nums">
      {count}
    </span>
  );
}

async function HeaderNotifications() {
  const talent = await requireTalent();
  const notifications = await getMyNotifications(talent.userId);
  return <StudioNotifications notifications={notifications} />;
}
