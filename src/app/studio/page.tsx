import { EmptyState, Panel, StatTile } from "@/components/shared/dashboard-ui";
import { Stagger, StaggerItem } from "@/components/shared/motion-ui";
import { RequestMixDonut, RequestsBars } from "@/components/shared/overview-charts";
import { buttonClass } from "@/components/ui/button";
import Link from "next/link";
import { connection } from "next/server";
import { Banknote, Clock, Heart, Inbox, Star } from "lucide-react";
import { greeting } from "@/lib/greeting";
import { cn, formatPKR } from "@/lib/utils";
import { MIN_RATING_ORDERS } from "@/features/catalogue/rating";
import { AvailabilityForm } from "@/features/studio/components/availability-form";
import { StudioHero } from "@/features/studio/components/studio-hero";
import { ProfileChecklist } from "@/features/studio/components/checklist";
import { BookingStatusBadge, dueLabel } from "@/features/studio/components/booking-ui";
import { CopyLinkButton } from "@/features/studio/components/copy-link-button";
import { buildChecklist, getMyBookings, getMyServices, getRequestCounts, getStudioStats, getStudioTrends, requireTalent } from "@/features/studio/queries";


export default async function StudioOverviewPage() {
  await connection();
  const talent = await requireTalent();
  const [stats, services, openBookings, trends, counts] = await Promise.all([
    getStudioStats(talent.id),
    getMyServices(talent.id),
    getMyBookings(talent.id, ["paid", "accepted", "in_progress"]),
    getStudioTrends(talent.id, 14),
    getRequestCounts(talent.id),
  ]);
  // New requests first (they need an answer), then recording work by deadline.
  const actionItems = [...openBookings.filter((b) => b.status === "paid"), ...openBookings.filter((b) => b.status !== "paid")].slice(0, 6);
  const hasActiveService = Boolean(services.standard?.active || services.urgent?.active);
  const checklist = buildChecklist(talent, hasActiveService);
  const today = new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "Asia/Karachi" });

  return (
    <>
      <StudioHero talent={talent} eyebrow={today} greeting={`${greeting()}, ${talent.displayName}`} />

      <ProfileChecklist items={checklist} />

      <Stagger className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        <StaggerItem>
          <StatTile
            label="New requests"
            icon={Inbox} tone="rose"
            value={stats.newRequests}
            note={stats.newRequests ? "Waiting for you to accept" : "Nothing waiting"}
            href="/studio/requests"
            highlight={stats.newRequests > 0}
            trend={trends.map((t) => t.requests)}
          />
        </StaggerItem>
        <StaggerItem>
          <StatTile
            label="Due in 24 hours"
            icon={Clock} tone="amber"
            value={stats.dueSoon}
            note={stats.dueSoon ? "Record these first" : "Nothing urgent"}
            href="/studio/requests?tab=active"
            highlight={stats.dueSoon > 0}
          />
        </StaggerItem>
        <StaggerItem>
          <StatTile
            label="Earned this month"
            icon={Banknote} tone="emerald"
            value={stats.monthEarningsPkr}
            prefix="PKR "
            note="After HEYLO's fee"
            href="/studio/earnings"
            trend={trends.map((t) => t.earnedPkr)}
          />
        </StaggerItem>
        <StaggerItem>
          <StatTile
            label="Tips collected"
            icon={Heart} tone="sky"
            value={stats.tipsCollectedPkr}
            prefix="PKR "
            note="100% yours from fan tips"
            href="/studio/earnings"
          />
        </StaggerItem>
        <StaggerItem>
          <StatTile
            label="Rating"
            icon={Star} tone="violet"
            value={talent.ratingCount >= MIN_RATING_ORDERS ? talent.ratingAvg.toFixed(1) : "New"}
            note={talent.ratingCount >= MIN_RATING_ORDERS ? `${talent.ratingCount} reviews` : "Ratings unlock after 5 orders"}
            href="/studio/reviews"
          />
        </StaggerItem>
      </Stagger>

      <div className="mt-6 grid gap-6 lg:grid-cols-5">
        <Panel title="Requests by stage" className="lg:col-span-3">
          <RequestMixDonut
            slices={[
              { name: "New", value: counts.new, color: "#f43f5e" },
              { name: "To deliver", value: counts.active, color: "#f59e0b" },
              { name: "Delivered", value: counts.done, color: "#10b981" },
              { name: "Rejected", value: counts.rejected, color: "#fb7185" },
              { name: "Closed", value: counts.closed, color: "#94a3b8" },
            ]}
          />
        </Panel>
        <Panel title="Last 14 days" className="lg:col-span-2" action={<span className="text-xs text-muted">requests received</span>}>
          <RequestsBars points={trends.map((t) => ({ label: t.label, value: t.requests }))} />
        </Panel>
      </div>

      <Panel title="Action needed" className="mt-6">
        {actionItems.length === 0 ? (
          <EmptyState title="You're all caught up">New requests and deadlines will show up here as they come in.</EmptyState>
        ) : (
          <Stagger className="-my-1 divide-y divide-border" delay={0.15}>
            {actionItems.map((b) => {
              const due = dueLabel(b.dueAt);
              const isNew = b.status === "paid";
              return (
                <StaggerItem key={b.id}>
                  <Link
                    href={isNew ? "/studio/requests" : "/studio/deliveries"}
                    className="group -mx-2 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg px-2 py-3 text-sm transition hover:bg-surface-2"
                  >
                    <BookingStatusBadge status={b.status} />
                    <span className="font-medium text-fg">For {b.recipientName}</span>
                    <span className="text-muted">{b.occasionLabel}</span>
                    {b.isUrgent && <span className="text-xs font-semibold text-amber-700 dark:text-amber-300">Urgent</span>}
                    <span className="ml-auto flex items-center gap-3">
                      <span className="text-xs text-muted tabular-nums">{formatPKR(b.earningsPkr)}</span>
                      {due && (
                        <span
                          className={cn(
                            "text-xs font-semibold tabular-nums",
                            due.overdue ? "text-red-600 dark:text-red-400" : due.soon ? "text-amber-700 dark:text-amber-300" : "text-muted",
                          )}
                        >
                          {due.text}
                        </span>
                      )}
                      <span className="text-muted transition group-hover:translate-x-0.5 group-hover:text-brand" aria-hidden>
                        →
                      </span>
                    </span>
                  </Link>
                </StaggerItem>
              );
            })}
          </Stagger>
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
            <Link href="/studio/promote" className={buttonClass("outline", "h-9 w-fit px-3 text-xs")}>
              Create promo post
            </Link>
            <Link href="/studio/profile" className={buttonClass("outline", "h-9 w-fit px-3 text-xs")}>
              Edit profile
            </Link>
          </div>
        </Panel>
      </div>
    </>
  );
}
