"use client";

import { CircleHelp, Film, Inbox, LayoutDashboard, Megaphone, Star, Tag, UserRound, Wallet } from "lucide-react";
import { DashboardNav, type DashboardNavLink } from "@/components/shared/dashboard-nav";

const LINKS: readonly DashboardNavLink[] = [
  { href: "/studio", label: "Overview", tone: "blue", icon: LayoutDashboard },
  { href: "/studio/requests", label: "Requests", tone: "rose", icon: Inbox },
  { href: "/studio/deliveries", label: "Deliveries", tone: "violet", icon: Film },
  { href: "/studio/services", label: "Services", tone: "amber", icon: Tag },
  { href: "/studio/earnings", label: "Earnings", tone: "emerald", icon: Wallet },
  { href: "/studio/reviews", label: "Reviews", tone: "amber", icon: Star },
  { href: "/studio/profile", label: "Profile", tone: "sky", icon: UserRound },
  { href: "/studio/promote", label: "Promote", tone: "rose", icon: Megaphone },
  { href: "/studio/help", label: "Help", tone: "violet", icon: CircleHelp },
];

/** `requestsBadge` is a server-rendered count slot shown on the Requests item. */
export function StudioNav({ requestsBadge }: { requestsBadge?: React.ReactNode }) {
  return (
    <DashboardNav
      links={LINKS}
      rootHref="/studio"
      layoutId="studio-nav-active"
      label="Studio"
      badges={{ "/studio/requests": requestsBadge }}
    />
  );
}
