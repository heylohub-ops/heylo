import { AlertTriangle, ArrowDownLeft, Percent, Wallet } from "lucide-react";
import { StatTile } from "@/components/shared/dashboard-ui";
import { PageTitle, Panel, formatDate } from "@/features/admin/components/admin-ui";
import { WalletAdjustForm } from "@/features/admin/components/wallet-adjust-form";
import { getAdminWallets } from "@/features/admin/queries";
import { cn, formatPKR } from "@/lib/utils";

const TOPUP_STATUS_STYLE: Record<string, string> = {
  initiated: "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300",
  succeeded: "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  failed: "border-red-500/40 bg-red-500/10 text-red-700 dark:text-red-300",
  expired: "border-border bg-surface-2 text-muted",
};

export default async function AdminWalletsPage() {
  const { summary, wallets, topups, issues } = await getAdminWallets();

  return (
    <>
      <PageTitle
        title="Wallets"
        subtitle="Customer wallet balances, Safepay top-ups and manual adjustments."
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatTile
          label="Customer balances"
          icon={Wallet}
          tone="blue"
          value={summary.totalBalancePkr}
          prefix="PKR "
          note={`Held across ${summary.walletCount} wallets (owed to customers)`}
        />
        <StatTile
          label="Topped up"
          icon={ArrowDownLeft}
          tone="emerald"
          value={summary.toppedUpPkr}
          prefix="PKR "
          note="Credited from the last 100 top-ups"
        />
        <StatTile
          label="Processing fees collected"
          icon={Percent}
          tone="violet"
          value={summary.processingFeesPkr}
          prefix="PKR "
          note="Charged on top to cover Safepay's fee"
        />
      </div>

      {issues.length > 0 && (
        <Panel title="Webhook problems" className="mt-6 border-red-500/30">
          <ul className="divide-y divide-border text-sm">
            {issues.map((issue) => (
              <li key={issue.id} className="flex items-start gap-2 py-2.5">
                <AlertTriangle className="mt-0.5 size-4 shrink-0 text-red-500" aria-hidden />
                <div className="min-w-0">
                  <p className="font-semibold text-fg">
                    {issue.type} <span className="font-mono text-xs text-muted">{issue.tracker ?? "no tracker"}</span>
                  </p>
                  <p className="text-xs text-muted">
                    {formatDate(issue.receivedAt)} · {issue.error}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </Panel>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
        <Panel title={`Recent top-ups (${topups.length})`}>
          {topups.length === 0 ? (
            <p className="text-sm text-muted">No top-ups yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead className="text-xs text-muted">
                  <tr>
                    <th className="py-2 font-medium">Customer</th>
                    <th className="py-2 font-medium">Credit</th>
                    <th className="py-2 font-medium">Fee</th>
                    <th className="py-2 font-medium">Charged</th>
                    <th className="py-2 font-medium">Status</th>
                    <th className="py-2 font-medium">Tracker</th>
                    <th className="py-2 font-medium">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {topups.map((t) => (
                    <tr key={t.id}>
                      <td className="py-2.5">
                        <p className="font-semibold text-fg">{t.customerName ?? "—"}</p>
                        <p className="text-xs text-muted">{t.customerEmail}</p>
                      </td>
                      <td className="py-2.5 tabular-nums">{formatPKR(t.creditPkr)}</td>
                      <td className="py-2.5 tabular-nums text-muted">{formatPKR(t.feePkr)}</td>
                      <td className="py-2.5 font-semibold tabular-nums">{formatPKR(t.chargedPkr)}</td>
                      <td className="py-2.5">
                        <span
                          className={cn(
                            "inline-flex rounded-full border px-2 py-0.5 text-xs font-medium capitalize",
                            TOPUP_STATUS_STYLE[t.status],
                          )}
                        >
                          {t.status}
                        </span>
                        {t.provider === "test" && <span className="ml-1 text-[10px] uppercase text-muted">test</span>}
                      </td>
                      <td className="max-w-[10rem] truncate py-2.5 font-mono text-xs text-muted">{t.tracker ?? "—"}</td>
                      <td className="py-2.5 text-xs text-muted">{formatDate(t.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>

        <div className="space-y-6">
          <Panel title="Adjust a wallet">
            <WalletAdjustForm />
          </Panel>

          <Panel title="Balances">
            {wallets.length === 0 ? (
              <p className="text-sm text-muted">No wallets yet.</p>
            ) : (
              <ul className="divide-y divide-border text-sm">
                {wallets.slice(0, 50).map((w) => (
                  <li key={w.customerId} className="flex items-center justify-between gap-3 py-2">
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-fg">{w.name ?? "—"}</p>
                      <p className="truncate text-xs text-muted">{w.email}</p>
                    </div>
                    <p className="shrink-0 font-bold tabular-nums text-fg">{formatPKR(w.balancePkr)}</p>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      </div>
    </>
  );
}
