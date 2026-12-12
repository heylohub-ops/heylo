import Link from "next/link";
import { ArrowDownLeft, ArrowUpRight, RotateCcw, SlidersHorizontal } from "lucide-react";
import { formatDate } from "@/components/shared/dashboard-ui";
import { cn, formatPKR } from "@/lib/utils";
import type { WalletTransaction } from "../queries";

const META = {
  topup: { label: "Money added", icon: ArrowDownLeft, tone: "text-emerald-600 dark:text-emerald-400" },
  order_charge: { label: "Order payment", icon: ArrowUpRight, tone: "text-fg" },
  order_refund: { label: "Refund", icon: RotateCcw, tone: "text-emerald-600 dark:text-emerald-400" },
  adjustment: { label: "Adjustment", icon: SlidersHorizontal, tone: "text-fg" },
} as const;

export function TransactionList({ transactions }: { transactions: WalletTransaction[] }) {
  return (
    <ul className="divide-y divide-border">
      {transactions.map((txn) => {
        const meta = META[txn.type];
        const Icon = meta.icon;
        return (
          <li key={txn.id} className="flex items-center gap-3 py-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-surface-2 text-muted">
              <Icon className="size-4" aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-fg">
                {meta.label}
                {txn.bookingRef && txn.bookingId && (
                  <>
                    {" · "}
                    <Link href={`/account/orders/${txn.bookingId}`} className="text-brand hover:underline">
                      {txn.bookingRef}
                    </Link>
                  </>
                )}
              </p>
              <p className="truncate text-[11px] text-muted">
                {formatDate(txn.createdAt)}
                {txn.type === "adjustment" && txn.note ? ` · ${txn.note}` : ""}
              </p>
            </div>
            <div className="text-right">
              <p className={cn("text-sm font-bold tabular-nums", txn.amountPkr > 0 ? META.topup.tone : meta.tone)}>
                {txn.amountPkr > 0 ? "+" : "−"}
                {formatPKR(Math.abs(txn.amountPkr))}
              </p>
              <p className="text-[11px] tabular-nums text-muted">Balance {formatPKR(txn.balanceAfter)}</p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
