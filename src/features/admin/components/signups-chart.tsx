"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

type Point = { date: string; count: number };

const label = (date: string) =>
  new Date(`${date}T00:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short" });

/**
 * Single-series bar chart: new signups per day. One hue (brand in light, brand-strong in dark;
 * both validated against the surface), 4px rounded tops on the baseline, 2px gaps,
 * hover/focus tooltip, and an equivalent data table for screen readers.
 */
export function SignupsChart({ data }: { data: Point[] }) {
  const [active, setActive] = useState<number | null>(null);
  const max = Math.max(1, ...data.map((d) => d.count));
  const total = data.reduce((sum, d) => sum + d.count, 0);
  const shown = active ?? null;

  return (
    <div>
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <p className="text-sm text-muted">
          <span className="text-2xl font-bold text-fg tabular-nums">{total}</span> in the last {data.length} days
        </p>
        <p className="min-h-5 text-sm text-fg tabular-nums" aria-live="polite">
          {shown !== null && (
            <>
              <span className="font-semibold">{data[shown].count}</span>{" "}
              <span className="text-muted">on {label(data[shown].date)}</span>
            </>
          )}
        </p>
      </div>

      <div className="relative" aria-hidden>
        {/* Recessive gridlines: top (max) and baseline. */}
        <div className="pointer-events-none absolute inset-x-0 top-0 border-t border-dashed border-border" />
        <span className="pointer-events-none absolute -top-2.5 right-0 bg-surface pl-1 text-[11px] text-muted tabular-nums">
          {max}
        </span>
        <div className="flex h-40 items-end gap-[2px] border-b border-border" onMouseLeave={() => setActive(null)}>
          {data.map((d, i) => (
            <button
              key={d.date}
              type="button"
              tabIndex={-1}
              onMouseEnter={() => setActive(i)}
              onFocus={() => setActive(i)}
              onClick={() => setActive(i)}
              className="group flex h-full flex-1 items-end"
            >
              <span
                className={cn(
                  "block w-full rounded-t-[4px] bg-brand transition-opacity dark:bg-brand-strong",
                  active !== null && active !== i && "opacity-40",
                )}
                style={{ height: d.count ? `${Math.max(4, (d.count / max) * 100)}%` : "0%" }}
              />
            </button>
          ))}
        </div>
        <div className="mt-1.5 flex justify-between text-[11px] text-muted">
          <span>{label(data[0].date)}</span>
          <span>{label(data[data.length - 1].date)}</span>
        </div>
      </div>

      <table className="sr-only">
        <caption>New signups per day</caption>
        <thead>
          <tr>
            <th scope="col">Date</th>
            <th scope="col">Signups</th>
          </tr>
        </thead>
        <tbody>
          {data.map((d) => (
            <tr key={d.date}>
              <td>{label(d.date)}</td>
              <td>{d.count}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
