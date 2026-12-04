"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import { CircleHelp, Film, Inbox, LayoutDashboard, Star, Tag, UserRound, Wallet } from "lucide-react";
import { focusRing } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { TONES } from "@/components/shared/dashboard-ui";

const LINKS = [
  { href: "/studio", label: "Overview", tone: "blue", icon: LayoutDashboard },
  { href: "/studio/requests", label: "Requests", tone: "rose", icon: Inbox },
  { href: "/studio/deliveries", label: "Deliveries", tone: "violet", icon: Film },
  { href: "/studio/services", label: "Services", tone: "amber", icon: Tag },
  { href: "/studio/earnings", label: "Earnings", tone: "emerald", icon: Wallet },
  { href: "/studio/reviews", label: "Reviews", tone: "amber", icon: Star },
  { href: "/studio/profile", label: "Profile", tone: "sky", icon: UserRound },
  { href: "/studio/help", label: "Help", tone: "violet", icon: CircleHelp },
] as const;

/**
 * Sidebar on large screens, a scrolling pill bar on small ones. The active background is one shared
 * element that slides between items. `requestsBadge` is a server-rendered count slot.
 */
export function StudioNav({ requestsBadge }: { requestsBadge?: React.ReactNode }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Studio" className="flex gap-1 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible lg:pb-0">
      {LINKS.map(({ href, label, icon: Icon, tone }) => {
        const active = href === "/studio" ? pathname === "/studio" : pathname.startsWith(href);
        return (
          <Link
            key={href}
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
                layoutId="studio-nav-active"
                className="absolute inset-0 rounded-lg bg-surface shadow-[0_1px_2px_rgb(0_0_0/0.06)] ring-1 ring-border"
                transition={{ type: "spring", stiffness: 500, damping: 40 }}
              />
            )}
            <span className={cn("relative grid size-6 place-items-center rounded-md bg-gradient-to-br text-white transition", active ? TONES[tone].chip : "from-fg/10 to-fg/10 !text-muted")}>
              <Icon className="size-3.5" aria-hidden />
            </span>
            <span className="relative">{label}</span>
            {href === "/studio/requests" && <span className="relative ml-auto">{requestsBadge}</span>}
          </Link>
        );
      })}
    </nav>
  );
}
