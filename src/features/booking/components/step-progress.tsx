"use client";

import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

export const BOOKING_STEPS = [
  { id: "details", label: "Details" },
  { id: "message", label: "Message" },
  { id: "delivery", label: "Delivery" },
  { id: "payment", label: "Review & Send" },
] as const;

export function StepProgress({
  current,
  onSelect,
}: {
  current: number;
  onSelect: (index: number) => void;
}) {
  return (
    <nav aria-label="Booking progress">
      <ol className="grid grid-cols-4 gap-2 sm:gap-3">
        {BOOKING_STEPS.map((step, index) => {
          const done = index < current;
          const active = index === current;
          return (
            <li key={step.id}>
              <button
                type="button"
                onClick={() => onSelect(index)}
                disabled={index > current}
                aria-current={active ? "step" : undefined}
                className={cn(
                  "group w-full rounded-md text-left outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-bg",
                  index > current && "cursor-not-allowed",
                )}
              >
                <span
                  className={cn(
                    "block h-1.5 rounded-full transition",
                    done || active ? "bg-brand" : "bg-border",
                  )}
                />
                <span className="mt-2 flex items-center gap-1.5">
                  <span
                    className={cn(
                      "grid size-5 shrink-0 place-items-center rounded-full text-[10px] font-bold transition",
                      done
                        ? "bg-brand text-white dark:text-slate-950"
                        : active
                          ? "border-2 border-brand text-brand"
                          : "border border-border text-muted",
                    )}
                  >
                    {done ? <Check className="size-3" aria-hidden /> : index + 1}
                  </span>
                  <span
                    className={cn(
                      "truncate text-[11px] font-semibold sm:text-xs",
                      active ? "text-fg" : "text-muted",
                    )}
                  >
                    {step.label}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
