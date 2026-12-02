import Link from "next/link";
import { Check, Circle } from "lucide-react";
import { Panel } from "@/components/shared/dashboard-ui";
import { cn } from "@/lib/utils";
import type { Checklist } from "../queries";

export function ProfileChecklist({ items }: { items: Checklist }) {
  const done = items.filter((i) => i.done).length;
  if (done === items.length) return null;
  return (
    <Panel title={`Get shop-ready (${done}/${items.length})`} className="mb-6">
      <ul className="grid gap-2">
        {items.map((item) => (
          <li key={item.key} className="flex items-center gap-2 text-sm">
            {item.done ? (
              <Check className="size-4 text-emerald-600" aria-label="Done" />
            ) : (
              <Circle className="size-4 text-muted" aria-label="To do" />
            )}
            {item.done ? (
              <span className="text-muted line-through">{item.label}</span>
            ) : (
              <Link href={item.href} className={cn("font-medium text-fg hover:text-brand hover:underline")}>
                {item.label}
              </Link>
            )}
          </li>
        ))}
      </ul>
    </Panel>
  );
}
