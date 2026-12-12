import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Info, Wallet } from "lucide-react";
import { EmptyState, Panel } from "@/components/shared/dashboard-ui";
import { buttonClass } from "@/components/ui/button";
import { requireUser } from "@/features/auth/queries";
import { TopupForm } from "@/features/wallet/components/topup-form";
import { TransactionList } from "@/features/wallet/components/transaction-list";
import { getMyWallet, getWalletFees } from "@/features/wallet/queries";
import { formatPKR } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Wallet | HEYLO",
  description: "Add money to your HEYLO wallet and see your payments and refunds.",
  robots: { index: false, follow: false },
};

type WalletSearchParams = Promise<Record<string, string | string[] | undefined>>;

export default function WalletPage({ searchParams }: { searchParams: WalletSearchParams }) {
  return (
    <Suspense fallback={<WalletSkeleton />}>
      <WalletContent searchParams={searchParams} />
    </Suspense>
  );
}

async function WalletContent({ searchParams }: { searchParams: WalletSearchParams }) {
  await requireUser("/account/wallet");
  const [params, wallet, fees] = await Promise.all([searchParams, getMyWallet(), getWalletFees()]);
  if (!wallet) return null;
  const cancelled = params.topup === "cancelled";

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px] xl:items-start">
      <div className="space-y-6">
        <section className="relative overflow-hidden rounded-2xl border border-border bg-gradient-to-br from-brand/15 via-surface to-surface p-6 shadow-sm">
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-muted">
            <Wallet className="size-4 text-brand" aria-hidden />
            Wallet balance
          </p>
          <p className="mt-2 text-4xl font-extrabold tracking-tight text-fg tabular-nums">{formatPKR(wallet.balance)}</p>
          <p className="mt-2 max-w-md text-sm text-muted">
            Pay for any HEYLO order straight from your balance. Refunds for declined or cancelled orders come back here instantly.
          </p>
          <Link href="/account/orders" className={buttonClass("outline", "mt-4")}>
            Place an order
          </Link>
        </section>

        {cancelled && (
          <p
            role="status"
            className="flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-sm text-amber-800 dark:text-amber-200"
          >
            <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
            Payment cancelled. Nothing was added to your wallet.
          </p>
        )}

        {wallet.pendingTopups.length > 0 && (
          <p className="flex items-start gap-2 rounded-xl border border-border bg-surface-2/50 p-3.5 text-sm text-muted">
            <Info className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />
            {wallet.pendingTopups.length === 1 ? "A top-up is" : `${wallet.pendingTopups.length} top-ups are`} waiting for payment
            confirmation. Paid top-ups appear here within a few minutes.
          </p>
        )}

        <Panel title="Activity">
          {wallet.transactions.length ? (
            <TransactionList transactions={wallet.transactions} />
          ) : (
            <EmptyState title="No activity yet">Money you add, order payments and refunds will show up here.</EmptyState>
          )}
        </Panel>
      </div>

      <aside className="xl:sticky xl:top-24">
        <Panel title="Add money">
          <TopupForm fees={fees} />
        </Panel>
        {fees.serviceFeePct > 0 && (
          <p className="mt-3 px-1 text-[11px] leading-relaxed text-muted">
            Orders include a {fees.serviceFeePct}% service fee, shown at checkout before you pay.
          </p>
        )}
      </aside>
    </div>
  );
}

function WalletSkeleton() {
  return (
    <div>
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-6">
          <div className="h-44 animate-pulse rounded-2xl border border-border bg-surface" />
          <div className="h-64 animate-pulse rounded-2xl border border-border bg-surface" />
        </div>
        <div className="h-96 animate-pulse rounded-2xl border border-border bg-surface" />
      </div>
    </div>
  );
}
