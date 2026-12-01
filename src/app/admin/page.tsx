import Link from "next/link";
import { formatPKR } from "@/lib/utils";
import { PageTitle, Panel } from "@/features/admin/components/admin-ui";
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

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatTile label="Total users" value={stats.totalUsers} note={`+${stats.newUsers7d} in the last 7 days`} href="/admin/users" />
        <StatTile
          label="Pending applications"
          value={t.pending_review}
          note={t.pending_review ? "Review now →" : "All caught up"}
          href="/admin/creators"
          highlight={t.pending_review > 0}
        />
        <StatTile label="Live creators" value={t.approved} note={`${t.rejected} rejected · ${t.suspended} suspended`} href="/admin/creators?status=approved" />
        <StatTile label="Revenue" value={formatPKR(stats.revenuePkr)} note={`${stats.totalBookings} bookings`} />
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

function StatTile({
  label,
  value,
  note,
  href,
  highlight,
}: {
  label: string;
  value: number | string;
  note: string;
  href?: string;
  highlight?: boolean;
}) {
  const body = (
    <>
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-2 text-3xl font-extrabold tracking-tight text-fg tabular-nums">{value}</p>
      <p className="mt-1 text-xs text-muted">{note}</p>
    </>
  );
  const className =
    "block rounded-xl border bg-surface p-5 transition " + (highlight ? "border-brand/60" : "border-border");
  return href ? (
    <Link href={href} className={`${className} hover:border-brand`}>
      {body}
    </Link>
  ) : (
    <div className={className}>{body}</div>
  );
}
