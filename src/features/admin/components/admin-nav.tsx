"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { focusRing } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/bookings", label: "Bookings" },
  { href: "/admin/creators", label: "Creators" },
  { href: "/admin/recommendations", label: "Recommendations" },
  { href: "/admin/users", label: "Users" },
  { href: "/admin/payouts", label: "Payments & Payouts" },
  { href: "/admin/wallets", label: "Wallets" },
  { href: "/admin/support", label: "Support" },
  { href: "/admin/categories", label: "Categories" },
  { href: "/admin/settings", label: "Settings" },
] as const;

export function AdminNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Admin" className="-mb-px flex gap-1 overflow-x-auto">
      {LINKS.map((link) => {
        const active = link.href === "/admin" ? pathname === "/admin" : pathname.startsWith(link.href);
        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "whitespace-nowrap border-b-2 px-3 py-3 text-sm font-medium transition",
              active ? "border-brand text-fg" : "border-transparent text-muted hover:text-fg",
              focusRing,
            )}
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
