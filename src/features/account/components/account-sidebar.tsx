"use client";

import { Film, Heart, LayoutDashboard, LifeBuoy, Package, UserRound } from "lucide-react";
import { DashboardNav, type DashboardNavLink } from "@/components/shared/dashboard-nav";

const LINKS: readonly DashboardNavLink[] = [
  { href: "/account", label: "Overview", tone: "blue", icon: LayoutDashboard },
  { href: "/account/profile", label: "Profile", tone: "sky", icon: UserRound },
  { href: "/account/orders", label: "Requests & Orders", tone: "amber", icon: Package },
  { href: "/account/deliveries", label: "Deliveries", tone: "violet", icon: Film },
  { href: "/account/favourites", label: "Favourites", tone: "rose", icon: Heart },
  { href: "/account/support", label: "Support", tone: "violet", icon: LifeBuoy },
];

/** `deliveriesBadge` is a server-rendered count of videos waiting to be watched. */
export function AccountSidebar({ deliveriesBadge }: { deliveriesBadge?: React.ReactNode }) {
  return (
    <DashboardNav
      links={LINKS}
      rootHref="/account"
      layoutId="account-nav-active"
      label="Your account"
      badges={{ "/account/deliveries": deliveriesBadge }}
    />
  );
}
