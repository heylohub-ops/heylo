import { PageTitle, Panel, StatTile } from "@/components/shared/dashboard-ui";
import { buttonClass } from "@/components/ui/button";
import Link from "next/link";
import { formatPKR } from "@/lib/utils";
import { AvailabilityForm } from "@/features/studio/components/availability-form";
import { ProfileChecklist } from "@/features/studio/components/checklist";
import { BookingStatusBadge, dueLabel } from "@/features/studio/components/booking-ui";
import { CopyLinkButton } from "@/features/studio/components/copy-link-button";
import { buildChecklist, getMyBookings, getMyServices, getStudioStats, requireTalent } from "@/features/studio/queries";

export default async function StudioOverviewPage() {
  const talent = await requireTalent();
  const [stats, services, openBookings] = await Promise.all([
    getStudioStats(talent.id),
    getMyServices(talent.id),
    getMyBookings(talent.id, ["paid", "accepted", "in_progress"]),
  ]);
  // New requests first (they need an answer), then recording work by deadline.
  const actionItems = [...openBookings.filter((b) => b.status === "paid"), ...openBookings.filter((b) => b.status !== "paid")].slice(0, 5);
  const hasActiveService = Boolean(services.standard?.active || services.urgent?.active);
  const checklist = buildChecklist(talent, hasActiveService);

  return (
    <>
      <PageTitle title={`Hi, ${talent.displayName}`} subtitle="Here's what's happening with your requests." />

      <ProfileChecklist items={checklist} />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        <StatTile
          label="New requests"
          value={stats.newRequests}
          note={stats.newRequests ? "Waiting for you to accept" : "Nothing waiting"}
          href="/studio/requests"
          highlight={stats.newRequests > 0}
        />
        <StatTile
          label="Due in 24 hours"
          value={stats.dueSoon}
          note={stats.dueSoon ? "Record these first" : "Nothing urgent"}
          href="/studio/requests?tab=active"
          highlight={stats.dueSoon > 0}
        />
        <StatTile label="Earned this month" value={formatPKR(stats.monthEarningsPkr)} note="After HEYLO's fee" href="/studio/earnings" />
        <StatTile label="Tips collected" value={formatPKR(stats.tipsCollectedPkr)} note="100% yours from fan tips" href="/studio/earnings" />
        <StatTile
          label="Rating"
          value={talent.ratingCount ? talent.ratingAvg.toFixed(1) : "–"}
          note={talent.ratingCount ? `${talent.ratingCount} review${talent.ratingCount === 1 ? "" : "s"}` : "No reviews yet"}
        />
      </div>

      <Panel title="Action needed" className="mt-6">
        {actionItems.length === 0 ? (
          <p className="text-sm text-muted">You&apos;re all caught up.</p>
        ) : (
          <ul className="divide-y divide-border">
            {actionItems.map((b) => {
              const due = dueLabel(b.dueAt);
              return (
                <li key={b.id}>
                  <Link
                    href={b.status === "paid" ? "/studio/requests" : "/studio/deliveries"}
                    className="flex flex-wrap items-center gap-x-3 gap-y-1 py-3 text-sm transition hover:text-brand"
                  >
                    <BookingStatusBadge status={b.status} />
                    <span className="font-medium text-fg">For {b.recipientName}</span>
                    <span className="text-muted">{b.occasionLabel}</span>
                    {b.isUrgent && <span className="text-xs font-semibold text-amber-700 dark:text-amber-300">Urgent</span>}
                    {due && <span className={due.overdue ? "ml-auto text-xs font-semibold text-red-600 dark:text-red-400" : "ml-auto text-xs text-muted"}>{due.text}</span>}
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </Panel>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Panel title="Availability">
          <AvailabilityForm accepting={talent.acceptingRequests} />
        </Panel>
        <Panel title="Your public page">
          <p className="text-sm text-muted">Fans find you at</p>
          <p className="mt-1 break-all text-sm font-semibold text-fg">/t/{talent.slug}</p>
          <p className="mt-3 text-xs text-muted">The public profile page is coming with the fan booking flow.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <CopyLinkButton path={`/t/${talent.slug}`} />
            <Link href="/studio/profile" className={buttonClass("outline", "h-9 w-fit px-3 text-xs")}>
              Edit profile
            </Link>
          </div>
        </Panel>
      </div>
    </>
  );
}
