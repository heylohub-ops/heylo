import Link from "next/link";
import { formatPKR } from "@/lib/utils";
import { PageTitle, Panel, StatusBadge, formatDate } from "@/features/admin/components/admin-ui";
import { SignupsChart } from "@/features/admin/components/signups-chart";
import { getOverviewStats, getTalents } from "@/features/admin/queries";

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
          note={t.pending_review ? "Waiting for your review" : "All caught up"}
          href="/admin/creators"
          highlight={t.pending_review > 0}
        />
        <StatTile label="Live creators" value={t.approved} note={`${t.rejected} rejected · ${t.suspended} suspended`} href="/admin/creators?status=approved" />
        <StatTile label="Revenue" value={formatPKR(stats.revenuePkr)} note={`${stats.totalBookings} bookings`} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Panel title="New signups">
          <SignupsChart data={stats.signupsByDay} />
        </Panel>

        <Panel
          title="Waiting for review"
          action={
            <Link href="/admin/creators" className="text-xs font-semibold text-brand hover:underline">
              Review all →
            </Link>
          }
        >
          {pending.length === 0 ? (
            <p className="text-sm text-muted">No applications waiting.</p>
          ) : (
            <ul className="divide-y divide-border">
              {pending.slice(0, 6).map((talent) => (
                <li key={talent.id} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-fg">{talent.displayName}</p>
                    <p className="truncate text-xs text-muted">
                      {talent.category ?? "No category"} · applied {formatDate(talent.createdAt)}
                    </p>
                  </div>
                  <StatusBadge status={talent.status} />
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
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
