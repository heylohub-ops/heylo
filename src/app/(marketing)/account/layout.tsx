import { Suspense } from "react";
import type { Metadata } from "next";
import { Container } from "@/components/shared/container";
import { DashboardSkeleton } from "@/components/shared/dashboard-ui";
import { AccountSidebar } from "@/features/account/components/account-sidebar";
import { getReadyToWatchCount } from "@/features/account/queries";

export const metadata: Metadata = {
  title: "My account | HEYLO",
  robots: { index: false, follow: false },
};

/** The fan dashboard: the site navbar stays on top, with a Studio-style sidebar for the account tabs. */
export default function AccountLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="studio-bg">
      <Container className="grid grid-cols-1 gap-6 py-6 lg:grid-cols-[13.5rem_minmax(0,1fr)] lg:gap-10 lg:py-8">
        <aside className="min-w-0 lg:sticky lg:top-24 lg:self-start">
          <AccountSidebar
            deliveriesBadge={
              <Suspense fallback={null}>
                <ReadyBadge />
              </Suspense>
            }
          />
        </aside>
        <div className="min-w-0">
          <Suspense fallback={<DashboardSkeleton />}>{children}</Suspense>
        </div>
      </Container>
    </div>
  );
}

async function ReadyBadge() {
  const count = await getReadyToWatchCount();
  if (!count) return null;
  return (
    <span
      className="grid min-w-5 place-items-center rounded-full bg-brand px-1.5 text-[11px] font-semibold leading-5 text-white tabular-nums"
      aria-label={`${count} video${count === 1 ? "" : "s"} ready to watch`}
    >
      {count}
    </span>
  );
}
