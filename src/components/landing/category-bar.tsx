"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Camera,
  Clapperboard,
  Laugh,
  Medal,
  Mic,
  MicVocal,
  Sparkles,
  Trophy,
  type LucideIcon,
} from "lucide-react";
import { Container } from "@/components/shared/container";
import { categories, type CategorySlug } from "@/data/mock";
import { cn } from "@/lib/utils";

const icons: Record<CategorySlug, LucideIcon> = {
  actors: Clapperboard,
  creators: Camera,
  singers: MicVocal,
  cricketers: Trophy,
  comedians: Laugh,
  sports: Medal,
  hosts: Mic,
};

type Tab = { key: "all" | CategorySlug; label: string; href: string; Icon: LucideIcon };

const tabs: Tab[] = [
  { key: "all", label: "All stars", href: "/browse", Icon: Sparkles },
  ...categories.map((c) => ({ key: c.slug, label: c.name, href: `/c/${c.slug}`, Icon: icons[c.slug] })),
];

export function CategoryBar() {
  const [active, setActive] = useState<Tab["key"]>("all");

  return (
    <section aria-label="Browse by category" className="py-4">
      <Container>
        <nav aria-label="Categories">
          <ul className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 py-1 sm:mx-0 sm:px-0">
            {tabs.map(({ key, label, href, Icon }) => {
              const isActive = active === key;
              return (
                <li key={key} className="shrink-0">
                  <Link
                    href={href}
                    onClick={() => setActive(key)}
                    aria-current={isActive ? "page" : undefined}
                    className={cn(
                      "inline-flex items-center gap-2 whitespace-nowrap rounded-xl border px-4 py-2.5 text-sm transition outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-bg",
                      isActive
                        ? "border-border bg-surface-2 font-semibold text-fg shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]"
                        : "border-transparent text-muted hover:bg-white/[0.04] hover:text-fg",
                    )}
                  >
                    <Icon className={cn("size-4", isActive && "text-brand-soft")} aria-hidden />
                    {label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </Container>
    </section>
  );
}
