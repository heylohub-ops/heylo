import { PageTitle, Panel, StatTile } from "@/components/shared/dashboard-ui";
import { buttonClass } from "@/components/ui/button";
import Link from "next/link";
import { formatPKR } from "@/lib/utils";
import { AvailabilityForm } from "@/features/studio/components/availability-form";
import { ProfileChecklist } from "@/features/studio/components/checklist";
import { buildChecklist, getMyServices, getStudioStats, requireTalent } from "@/features/studio/queries";

export default async function StudioOverviewPage() {
  const talent = await requireTalent();
  const [stats, services] = await Promise.all([getStudioStats(talent.id), getMyServices(talent.id)]);
  const hasActiveService = Boolean(services.standard?.active || services.urgent?.active);
  const checklist = buildChecklist(talent, hasActiveService);

  return (
    <>
      <PageTitle title={`Hi, ${talent.displayName}`} subtitle="Here's what's happening with your requests." />

      <ProfileChecklist items={checklist} />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatTile
          label="New requests"
          value={stats.newRequests}
          note={stats.newRequests ? "Waiting for you to accept" : "Nothing waiting"}
          href="/studio/requests"
          highlight={stats.newRequests > 0}
        />
        <StatTile label="In progress" value={stats.inProgress} note="Accepted, still to record" href="/studio/requests" />
        <StatTile label="Earned this month" value={formatPKR(stats.monthEarningsPkr)} note="After HEYLO's fee" href="/studio/earnings" />
        <StatTile
          label="Rating"
          value={talent.ratingCount ? talent.ratingAvg.toFixed(1) : "–"}
          note={talent.ratingCount ? `${talent.ratingCount} review${talent.ratingCount === 1 ? "" : "s"}` : "No reviews yet"}
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Panel title="Availability">
          <AvailabilityForm accepting={talent.acceptingRequests} awayUntil={talent.awayUntil} />
        </Panel>
        <Panel title="Your public page">
          <p className="text-sm text-muted">Fans find you at</p>
          <p className="mt-1 break-all text-sm font-semibold text-fg">/t/{talent.slug}</p>
          <p className="mt-3 text-xs text-muted">The public profile page is coming with the fan booking flow.</p>
          <Link href="/studio/profile" className={buttonClass("outline", "mt-4 h-9 w-fit px-3 text-xs")}>
            Edit profile
          </Link>
        </Panel>
      </div>
    </>
  );
}
