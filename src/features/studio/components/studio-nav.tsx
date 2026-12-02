"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { focusRing } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/studio", label: "Overview" },
  { href: "/studio/requests", label: "Requests" },
  { href: "/studio/deliveries", label: "Deliveries" },
  { href: "/studio/services", label: "Services" },
  { href: "/studio/earnings", label: "Earnings" },
  { href: "/studio/reviews", label: "Reviews" },
  { href: "/studio/profile", label: "Profile" },
  { href: "/studio/help", label: "Help" },
] as const;

export function StudioNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Studio" className="-mb-px flex gap-1 overflow-x-auto">
      {LINKS.map((link) => {
        const active = link.href === "/studio" ? pathname === "/studio" : pathname.startsWith(link.href);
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
