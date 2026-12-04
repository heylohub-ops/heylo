"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { focusRing } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type RequestTabItem = { key: string; label: string; count: number; href: string };

/** Segmented filter. The highlight is one shared element that slides to the chosen tab. */
export function RequestTabs({ tabs, active }: { tabs: RequestTabItem[]; active: string }) {
  return (
    <div className="mb-5 inline-flex max-w-full gap-0.5 overflow-x-auto rounded-lg border border-border bg-surface-2 p-1" role="tablist" aria-label="Filter requests">
      {tabs.map((t) => {
        const on = t.key === active;
        return (
          <Link
            key={t.key}
            role="tab"
            aria-selected={on}
            href={t.href}
            className={cn("relative whitespace-nowrap rounded-md px-3 py-1.5 text-sm font-medium transition-colors", on ? "text-fg" : "text-muted hover:text-fg", focusRing)}
          >
            {on && (
              <motion.span
                layoutId="request-tab-active"
                className="absolute inset-0 rounded-md bg-surface shadow-[0_1px_2px_rgb(0_0_0/0.08)] ring-1 ring-border"
                transition={{ type: "spring", stiffness: 500, damping: 40 }}
              />
            )}
            <span className="relative">
              {t.label} <span className={cn("tabular-nums", on ? "text-brand" : "text-muted")}>{t.count}</span>
            </span>
          </Link>
        );
      })}
    </div>
  );
}
