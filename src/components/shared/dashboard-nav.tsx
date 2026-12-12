"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import { focusRing } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { TONES, type Tone } from "./dashboard-ui";

export type DashboardNavLink = {
  href: string;
  label: string;
  tone: Tone;
  icon: React.ComponentType<{ className?: string }>;
  /** Draw a thin divider above this item on large screens. */
  dividerBefore?: boolean;
};

type NavProps = {
  links: readonly DashboardNavLink[];
  /** The overview link, which is only active on its exact path. */
  rootHref: string;
  layoutId: string;
  label: string;
  badges?: Record<string, React.ReactNode>;
};

/**
 * Sidebar on large screens, a scrolling pill bar on small ones. The active background is one shared
 * element that slides between items. `badges` maps an href to a server-rendered slot (e.g. a count).
 */
export function DashboardNav(props: NavProps) {
  // Dynamic routes (e.g. /account/orders/[id]) can't read the path while prerendering, so the
  // static shell shows the nav with nothing active and the highlight streams in.
  return (
    <Suspense fallback={<NavList {...props} pathname={null} />}>
      <NavWithPath {...props} />
    </Suspense>
  );
}

function NavWithPath(props: NavProps) {
  return <NavList {...props} pathname={usePathname()} />;
}

function NavList({ links, rootHref, layoutId, label, badges, pathname }: NavProps & { pathname: string | null }) {
  return (
    <nav aria-label={label} className="flex gap-1 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible lg:pb-0">
      {links.map(({ href, label: text, icon: Icon, tone, dividerBefore }) => {
        const active = pathname !== null && (href === rootHref ? pathname === rootHref : pathname === href || pathname.startsWith(`${href}/`));
        return (
          <div key={href} className="contents">
            {dividerBefore && <span className="my-2 hidden h-px bg-border lg:block" aria-hidden />}
            <Link
              href={href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "relative flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                active ? "text-fg" : "text-muted hover:text-fg",
                focusRing,
              )}
            >
              {active && (
                <motion.span
                  layoutId={layoutId}
                  className="absolute inset-0 rounded-lg bg-surface shadow-[0_1px_2px_rgb(0_0_0/0.06)] ring-1 ring-border"
                  transition={{ type: "spring", stiffness: 500, damping: 40 }}
                />
              )}
              <span className={cn("relative grid size-6 place-items-center rounded-md bg-gradient-to-br text-white transition", active ? TONES[tone].chip : "from-fg/10 to-fg/10 !text-muted")}>
                <Icon className="size-3.5" aria-hidden />
              </span>
              <span className="relative">{text}</span>
              {badges?.[href] && <span className="relative ml-auto">{badges[href]}</span>}
            </Link>
          </div>
        );
      })}
    </nav>
  );
}
