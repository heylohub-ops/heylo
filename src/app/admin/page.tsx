import Link from "next/link";
import { formatPKR } from "@/lib/utils";
import { PageTitle, Panel, StatTile } from "@/components/shared/dashboard-ui";
import { CreatorApplicationCard } from "@/features/admin/components/creator-application-card";
import { SignupsChart } from "@/features/admin/components/signups-chart";
import { getOverviewStats, getTalents } from "@/features/admin/queries";

const PENDING_ON_OVERVIEW = 10;

export default async function AdminOverviewPage() {
  const [stats, pending] = await Promise.all([getOverviewStats(), getTalents("pending_review")]);
  const t = stats.talentCounts;

  return (
    <>
      <PageTitle title="Overview" subtitle="How HEYLO is doing right now." />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatTile label="Total users" value={stats.totalUsers} note={`+${stats.newUsers7d} in the last 7 days`} href="/admin/users" />
        <StatTile
          label="Pending applications"
          value={t.pending_review}
          note={t.pending_review ? "Review now →" : "All caught up"}
          href="/admin/creators"
          highlight={t.pending_review > 0}
        />
        <StatTile label="Live creators" value={t.approved} note={`${t.rejected} rejected · ${t.suspended} suspended`} href="/admin/creators?status=approved" />
        <StatTile label="Revenue" value={formatPKR(stats.revenuePkr)} note={`${stats.totalBookings} bookings`} href="/admin/bookings" />
        <StatTile
          label="Pending payouts"
          value={stats.pendingPayouts}
          note={stats.pendingPayouts ? "Review payout queue →" : "No payouts waiting"}
          href="/admin/payouts"
          highlight={stats.pendingPayouts > 0}
        />
        <StatTile
          label="Open support tickets"
          value={stats.openTickets}
          note={stats.openTickets ? "Respond in support →" : "Inbox clear"}
          href="/admin/support"
          highlight={stats.openTickets > 0}
        />
      </div>

      <Panel className="mt-6 p-0">
        <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-4">
          <h2 className="text-sm font-semibold text-fg">
            Creator applications waiting for review{" "}
            <span className="tabular-nums text-muted">({pending.length})</span>
          </h2>
          {pending.length > PENDING_ON_OVERVIEW && (
            <Link href="/admin/creators" className="text-xs font-semibold text-brand hover:underline">
              See all {pending.length} →
            </Link>
          )}
        </div>
        {pending.length === 0 ? (
          <p className="p-5 text-sm text-muted">
            No applications waiting. New ones appear here when someone applies via “Join as a star”.
          </p>
        ) : (
          <ul className="divide-y divide-border">
            {pending.slice(0, PENDING_ON_OVERVIEW).map((talent) => (
              <li key={talent.id}>
                <CreatorApplicationCard talent={talent} />
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel title="New signups" className="mt-6">
        <SignupsChart data={stats.signupsByDay} />
      </Panel>
    </>
  );
}
