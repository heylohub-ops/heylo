import { PageTitle, Panel, StatTile, formatDate } from "@/components/shared/dashboard-ui";
import { cn, formatPKR } from "@/lib/utils";
import { PayoutAccountForm, RequestPayoutForm } from "@/features/studio/components/payout-forms";
import { getEarnings, requireTalent, type LedgerRow, type PayoutRow } from "@/features/studio/queries";

const LEDGER_LABEL: Record<LedgerRow["type"], string> = { earning: "Earning", reversal: "Refund", payout: "Payout", adjustment: "Adjustment" };
const PAYOUT_LABEL: Record<PayoutRow["status"], string> = { pending: "Requested", processing: "Processing", paid: "Paid", failed: "Failed", cancelled: "Cancelled" };

export default async function StudioEarningsPage() {
  const talent = await requireTalent("/studio/earnings");
  const e = await getEarnings(talent.id);

  return (
    <>
      <PageTitle title="Earnings" subtitle="What you've earned, and getting it paid to you." />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        <StatTile label="Available to withdraw" value={formatPKR(e.availablePkr)} note={e.requestedPkr ? `${formatPKR(e.requestedPkr)} already requested` : "From completed videos"} highlight={e.availablePkr > 0} />
        <StatTile label="On the way" value={formatPKR(e.awaitingPkr)} note="Accepted or delivered, not completed yet" />
        <StatTile label="Lifetime earned" value={formatPKR(e.lifetimeEarnedPkr)} note="After HEYLO's fee" />
        <StatTile label="Tips collected" value={formatPKR(e.tipsCollectedPkr)} note="100% yours from fan tips" />
        <StatTile label="Paid out" value={formatPKR(e.paidOutPkr)} note="Sent to your account" />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Panel title="Request a payout">
          <RequestPayoutForm availablePkr={e.availablePkr} hasAccount={Boolean(e.account)} />
        </Panel>
        <Panel title="Payout details">
          <PayoutAccountForm account={e.account} />
        </Panel>
      </div>

      <Panel title="Payouts" className="mt-6 p-0">
        {e.payouts.length === 0 ? (
          <p className="p-5 text-sm text-muted">No payouts yet.</p>
        ) : (
          <Table head={["Date", "Amount", "To", "Status", "Reference"]}>
            {e.payouts.map((p) => (
              <tr key={p.id}>
                <td className="px-5 py-3">{formatDate(p.paidAt ?? p.createdAt)}</td>
                <td className="px-5 py-3 tabular-nums">{formatPKR(p.amountPkr)}</td>
                <td className="px-5 py-3 text-muted">{p.destination ?? "–"}</td>
                <td className="px-5 py-3">{PAYOUT_LABEL[p.status]}</td>
                <td className="px-5 py-3 text-muted">{p.reference ?? "–"}</td>
              </tr>
            ))}
          </Table>
        )}
      </Panel>

      <Panel title="Ledger" className="mt-6 p-0">
        {e.ledger.length === 0 ? (
          <p className="p-5 text-sm text-muted">Nothing here yet. Earnings appear when a fan&apos;s video is completed.</p>
        ) : (
          <Table head={["Date", "Type", "Details", "Amount"]}>
            {e.ledger.map((l) => (
              <tr key={l.id}>
                <td className="px-5 py-3">{formatDate(l.createdAt)}</td>
                <td className="px-5 py-3">{LEDGER_LABEL[l.type]}</td>
                <td className="px-5 py-3 text-muted">{l.description ?? "–"}</td>
                <td className={cn("px-5 py-3 text-right tabular-nums", l.amountPkr < 0 ? "text-fg" : "font-semibold text-emerald-700 dark:text-emerald-300")}>
                  {l.amountPkr > 0 ? "+" : "−"}
                  {formatPKR(Math.abs(l.amountPkr))}
                </td>
              </tr>
            ))}
          </Table>
        )}
      </Panel>
    </>
  );
}

function Table({ head, children }: { head: string[]; children: React.ReactNode }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="border-y border-border bg-surface-2/60 text-xs text-muted">
          <tr>
            {head.map((h, i) => (
              <th key={h} scope="col" className={cn("px-5 py-2 font-medium", i === head.length - 1 && h === "Amount" && "text-right")}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">{children}</tbody>
      </table>
    </div>
  );
}
