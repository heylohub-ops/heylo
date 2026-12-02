import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Container } from "@/components/shared/container";
import { DashboardSkeleton } from "@/components/shared/dashboard-ui";
import { Logo } from "@/components/shared/logo";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { focusRing } from "@/components/ui/button";
import { StudioNav } from "@/features/studio/components/studio-nav";
import { LiveUpdates } from "@/features/studio/components/live-updates";
import { requireTalent } from "@/features/studio/queries";

export const metadata: Metadata = {
  title: "Studio | HEYLO",
  robots: { index: false, follow: false },
};

export default function StudioLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-1 flex-col bg-surface-2/40">
      <header className="sticky top-0 z-40 border-b border-border bg-bg">
        <Container className="flex h-14 items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Logo className={focusRing} />
            <span className="rounded-md bg-brand-soft px-2 py-0.5 text-xs font-semibold text-brand">Studio</span>
          </div>
          <div className="flex items-center gap-1">
            <Link
              href="/"
              className={`inline-flex items-center gap-1 rounded-md px-2 py-1.5 text-sm text-muted transition hover:text-brand ${focusRing}`}
            >
              View site <ArrowUpRight className="size-3.5" aria-hidden />
            </Link>
            <ThemeToggle className="size-9" />
          </div>
        </Container>
        <Container>
          <StudioNav />
        </Container>
      </header>

      <Container className="py-8">
        {/* The session check streams in here; the header above is part of the static shell. */}
        <Suspense fallback={<DashboardSkeleton />}>
          <StudioGate>{children}</StudioGate>
        </Suspense>
      </Container>
    </div>
  );
}

async function StudioGate({ children }: { children: React.ReactNode }) {
  const talent = await requireTalent();
  return (
    <>
      <LiveUpdates talentId={talent.id} />
      {children}
    </>
  );
}
