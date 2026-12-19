import { Banknote, CheckCircle2, Clock, Coins, Percent, RotateCcw, Wallet } from "lucide-react";
import { PAYOUT_METHODS } from "@/features/studio/schemas";
import { AdminPayoutActions } from "@/features/admin/components/payout-actions";
import { RetryRefundButton } from "@/features/admin/components/refund-actions";
import { PageTitle, Panel, formatDate } from "@/features/admin/components/admin-ui";
import { StatTile } from "@/components/shared/dashboard-ui";
import { getAdminPaymentsAndPayouts } from "@/features/admin/queries";
import { cn, formatPKR } from "@/lib/utils";

const PAYOUT_STATUS_STYLE: Record<string, string> = {
  pending: "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300",
  processing: "border-brand/40 bg-brand-soft text-brand",
  paid: "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  failed: "border-red-500/40 bg-red-500/10 text-red-700 dark:text-red-300",
  cancelled: "border-border bg-surface-2 text-muted",
};

export default async function AdminPayoutsPage() {
  const { summary, payouts, payments, pendingRefunds } = await getAdminPaymentsAndPayouts();

  return (
    <>
      <PageTitle
        title="Payments & Payouts"
        subtitle="Customer spending (GMV), HEYLO commission, creator payout requests and transaction history."
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatTile
          label="Total booking value (GMV)"
          icon={Banknote}
          tone="blue"
          value={summary.gmvPkr}
          prefix="PKR "
          note="Gross customer spend on paid orders"
        />
        <StatTile
          label="HEYLO commission"
          icon={Coins}
          tone="emerald"
          value={summary.commissionPkr}
          prefix="PKR "
          note="Platform revenue on completed orders"
        />
        <StatTile
          label="Service fees"
          icon={Percent}
          tone="emerald"
          value={summary.serviceFeesPkr}
          prefix="PKR "
          note="HEYLO service fees on paid orders (returned on refunds)"
        />
        <StatTile
          label="Creator earnings"
          icon={Wallet}
          tone="violet"
          value={summary.creatorEarningsPkr}
          prefix="PKR "
          note="Net earned by creators on completed orders"
        />
        <StatTile
          label="Pending payouts"
          icon={Clock}
          tone="amber"
          value={summary.pendingPayoutsPkr}
          prefix="PKR "
          note="Awaiting manual transfer"
          highlight={summary.pendingPayoutsPkr > 0}
        />
        <StatTile
          label="Paid out"
          icon={CheckCircle2}
          tone="sky"
          value={summary.paidOutPkr}
          prefix="PKR "
          note="Settled to creator accounts"
        />
        <StatTile
          label="Refunds issued"
          icon={RotateCcw}
          tone="rose"
          value={summary.refundsPkr}
          prefix="PKR "
          note="Succeeded customer refunds"
        />
      </div>

      <Panel title={`Creator payout queue (${payouts.length})`} className="mt-6">
        {payouts.length === 0 ? (
          <p className="text-sm text-muted">No payout requests yet.</p>
        ) : (
          <ul className="divide-y divide-border">
            {payouts.map((p) => {
              const methodKey = (p.account?.method ?? p.method ?? "") as keyof typeof PAYOUT_METHODS;
              const methodLabel = PAYOUT_METHODS[methodKey] ?? p.method ?? "Not set";
              return (
                <li key={p.id} className="py-4 first:pt-0 last:pb-0">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-semibold text-fg">{p.talentName}</p>
                        <span
                          className={cn(
                            "inline-flex rounded-full border px-2 py-0.5 text-xs font-medium capitalize",
                            PAYOUT_STATUS_STYLE[p.status] ?? PAYOUT_STATUS_STYLE.cancelled,
                          )}
                        >
                          {p.status}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-muted">
                        Requested {formatDate(p.createdAt)}
                        {p.paidAt ? ` · Paid ${formatDate(p.paidAt)}` : ""}
                        {p.reference ? ` · Ref: ${p.reference}` : ""}
                      </p>
                    </div>
                    <p className="text-lg font-extrabold text-fg tabular-nums">{formatPKR(p.amountPkr)}</p>
                  </div>

                  {p.account ? (
                    <div className="mt-2.5 grid gap-2 rounded-lg bg-surface-2 px-3.5 py-2.5 text-xs sm:grid-cols-3">
                      <div>
                        <span className="text-muted">Method: </span>
                        <span className="font-semibold text-fg">
                          {methodLabel}
                          {p.account.bankName ? ` (${p.account.bankName})` : ""}
                        </span>
                      </div>
                      <div>
                        <span className="text-muted">Title: </span>
                        <span className="font-semibold text-fg">{p.account.accountTitle}</span>
                      </div>
                      <div>
                        <span className="text-muted">Account / IBAN: </span>
                        <span className="font-mono font-semibold text-fg">{p.account.accountNumber}</span>
                      </div>
                    </div>
                  ) : (
                    <p className="mt-2 text-xs text-muted">Destination: {p.destination ?? "No payout account found"}</p>
                  )}

                  {p.notes && <p className="mt-2 text-xs text-muted">Notes: {p.notes}</p>}

                  <AdminPayoutActions payoutId={p.id} status={p.status} />
                </li>
              );
            })}
          </ul>
        )}
      </Panel>

      <Panel title={`Safepay refunds to send (${pendingRefunds.length})`} className="mt-6">
        {pendingRefunds.length === 0 ? (
          <p className="text-sm text-muted">No refunds are waiting. Cancelled and declined paid orders queue one automatically.</p>
        ) : (
          <ul className="divide-y divide-border">
            {pendingRefunds.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                <div>
                  <p className="font-semibold text-fg">
                    {r.refCode} <span className="font-mono text-xs text-muted">{r.providerRef ?? "queued"}</span>
                  </p>
                  <p className="text-xs text-muted">
                    Refund to customer: {formatPKR(r.amountPkr)} (paid minus Safepay&apos;s fee and tax) ·{" "}
                    <span className={cn("capitalize", r.status === "failed" ? "text-red-600 dark:text-red-400" : "text-amber-700 dark:text-amber-300")}>
                      {r.status}
                    </span>{" "}
                    · {formatDate(r.createdAt)}
                  </p>
                </div>
                <RetryRefundButton bookingId={r.bookingId} status={r.status} />
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel title={`Transactions & Refunds (${payments.length})`} className="mt-6 p-0">
        {payments.length === 0 ? (
          <p className="px-5 pb-5 text-sm text-muted">No payment transactions recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="border-y border-border bg-surface-2/60 text-xs text-muted">
                <tr>
                  <th scope="col" className="px-5 py-2 font-medium">Date</th>
                  <th scope="col" className="px-5 py-2 font-medium">Booking</th>
                  <th scope="col" className="px-5 py-2 font-medium">Type</th>
                  <th scope="col" className="px-5 py-2 font-medium">Provider / Method</th>
                  <th scope="col" className="px-5 py-2 font-medium">Transaction ID</th>
                  <th scope="col" className="px-5 py-2 font-medium">Status</th>
                  <th scope="col" className="px-5 py-2 text-right font-medium">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {payments.map((tx) => (
                  <tr key={tx.id}>
                    <td className="px-5 py-3 text-muted">{formatDate(tx.createdAt)}</td>
                    <td className="px-5 py-3 font-mono text-xs font-semibold text-fg">{tx.refCode}</td>
                    <td className="px-5 py-3 capitalize">{tx.kind}</td>
                    <td className="px-5 py-3 text-muted">
                      {tx.provider}
                      {tx.method ? ` · ${tx.method}` : ""}
                    </td>
                    <td className="px-5 py-3 font-mono text-xs text-muted">{tx.providerRef ?? "–"}</td>
                    <td className="px-5 py-3 capitalize">{tx.status}</td>
                    <td
                      className={cn(
                        "px-5 py-3 text-right font-semibold tabular-nums",
                        tx.kind === "refund" ? "text-red-600 dark:text-red-400" : "text-fg",
                      )}
                    >
                      {tx.kind === "refund" ? "−" : ""}
                      {formatPKR(tx.amountPkr)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </>
  );
}
