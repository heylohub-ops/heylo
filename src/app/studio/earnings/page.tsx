import { PageBanner, Panel, StatTile, formatDate } from "@/components/shared/dashboard-ui";
import { EarningsChart } from "@/components/shared/earnings-chart";
import { Stagger, StaggerItem } from "@/components/shared/motion-ui";
import { Banknote, Heart, Hourglass, PiggyBank, Send, Wallet } from "lucide-react";
import { cn, formatPKR } from "@/lib/utils";
import { PayoutAccountForm, RequestPayoutForm } from "@/features/studio/components/payout-forms";
import { getEarnings, getStudioTrends, requireTalent, type LedgerRow, type PayoutRow } from "@/features/studio/queries";

const LEDGER_LABEL: Record<LedgerRow["type"], string> = { earning: "Earning", reversal: "Refund", payout: "Payout", adjustment: "Adjustment" };
const PAYOUT_LABEL: Record<PayoutRow["status"], string> = { pending: "Requested", processing: "Processing", paid: "Paid", failed: "Failed", cancelled: "Cancelled" };

export default async function StudioEarningsPage() {
  const talent = await requireTalent("/studio/earnings");
  const [e, trends] = await Promise.all([getEarnings(talent.id), getStudioTrends(talent.id, 30)]);
  const monthTotal = trends.reduce((a, t) => a + t.earnedPkr, 0);

  return (
    <>
      <PageBanner title="Earnings" subtitle="What you've earned, and getting it paid to you." icon={Wallet} tone="emerald" facts={[{ label: "Available", value: formatPKR(e.availablePkr) }, { label: "Tips", value: formatPKR(e.tipsCollectedPkr) }, { label: "Paid out", value: formatPKR(e.paidOutPkr) }]} />

      <Stagger className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        <StaggerItem>
          <StatTile label="Available to withdraw" icon={Banknote} tone="emerald" value={e.availablePkr} prefix="PKR " note={e.requestedPkr ? `${formatPKR(e.requestedPkr)} already requested` : "From completed videos"} highlight={e.availablePkr > 0} />
        </StaggerItem>
        <StaggerItem>
          <StatTile label="On the way" icon={Hourglass} tone="amber" value={e.awaitingPkr} prefix="PKR " note="Accepted or delivered, not completed yet" />
        </StaggerItem>
        <StaggerItem>
          <StatTile label="Lifetime earned" icon={PiggyBank} tone="violet" value={e.lifetimeEarnedPkr} prefix="PKR " note="After HEYLO's fee" trend={trends.map((t) => t.earnedPkr)} />
        </StaggerItem>
        <StaggerItem>
          <StatTile label="Tips collected" icon={Heart} tone="rose" value={e.tipsCollectedPkr} prefix="PKR " note="100% yours from fan tips" />
        </StaggerItem>
        <StaggerItem>
          <StatTile label="Paid out" icon={Send} tone="sky" value={e.paidOutPkr} prefix="PKR " note="Sent to your account" />
        </StaggerItem>
      </Stagger>

      <Panel title="Last 30 days" className="mt-6" action={<span className="text-xs text-muted tabular-nums">{formatPKR(monthTotal)} earned</span>}>
        <EarningsChart points={trends.map((t) => ({ label: t.label, value: t.earnedPkr }))} />
      </Panel>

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
          <p className="px-5 pb-5 text-sm text-muted">No payouts yet.</p>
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
          <p className="px-5 pb-5 text-sm text-muted">Nothing here yet. Earnings appear when a fan&apos;s video is completed.</p>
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
