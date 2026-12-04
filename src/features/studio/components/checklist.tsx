import Link from "next/link";
import { Check } from "lucide-react";
import { Panel } from "@/components/shared/dashboard-ui";
import { cn } from "@/lib/utils";
import type { Checklist } from "../queries";

export function ProfileChecklist({ items }: { items: Checklist }) {
  const done = items.filter((i) => i.done).length;
  if (done === items.length) return null;
  const pct = Math.round((done / items.length) * 100);
  return (
    <Panel className="mb-6">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-sm font-semibold text-fg">Finish setting up your shop</h2>
        <span className="text-xs text-muted tabular-nums">
          {done} of {items.length} done
        </span>
      </div>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-surface-2" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Setup progress">
        <div className="h-full rounded-full bg-brand transition-[width] duration-700 ease-out" style={{ width: `${pct}%` }} />
      </div>
      <ul className="mt-4 grid gap-x-6 gap-y-2 sm:grid-cols-2">
        {items.map((item) => (
          <li key={item.key} className="flex items-center gap-2.5 text-sm">
            <span
              className={cn("grid size-4 shrink-0 place-items-center rounded-full border", item.done ? "border-brand bg-brand text-white" : "border-border")}
              aria-hidden
            >
              {item.done && <Check className="size-3" strokeWidth={3} />}
            </span>
            {item.done ? (
              <span className="text-muted line-through">{item.label}</span>
            ) : (
              <Link href={item.href} className="font-medium text-fg hover:text-brand hover:underline">
                {item.label}
              </Link>
            )}
          </li>
        ))}
      </ul>
    </Panel>
  );
}
