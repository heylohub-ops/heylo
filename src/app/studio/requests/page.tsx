import Link from "next/link";
import { PageTitle, Panel } from "@/components/shared/dashboard-ui";
import { focusRing } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { BookingSummary } from "@/features/studio/components/booking-ui";
import { RespondForm } from "@/features/studio/components/respond-form";
import { REQUEST_TABS, getMyBookings, getRequestCounts, requireTalent, type RequestTab } from "@/features/studio/queries";

const TABS = Object.keys(REQUEST_TABS) as RequestTab[];

const EMPTY: Record<RequestTab, string> = {
  new: "No new requests. When a fan books and pays, it shows up here.",
  active: "Nothing waiting for a video right now.",
  done: "No delivered videos yet.",
  rejected: "No rejected requests.",
  closed: "No expired, cancelled or refunded requests.",
};

export default async function StudioRequestsPage({ searchParams }: PageProps<"/studio/requests">) {
  const { tab: raw } = await searchParams;
  const tab = TABS.find((t) => t === raw) ?? "new";
  const talent = await requireTalent("/studio/requests");
  const [bookings, counts] = await Promise.all([getMyBookings(talent.id, REQUEST_TABS[tab].statuses), getRequestCounts(talent.id)]);

  return (
    <>
      <PageTitle title="Requests" subtitle="Accept the requests you want to do, then record and deliver your video." />

      <div className="mb-4 flex flex-wrap gap-2" role="tablist" aria-label="Filter requests">
        {TABS.map((t) => {
          const active = t === tab;
          return (
            <Link
              key={t}
              role="tab"
              aria-selected={active}
              href={t === "new" ? "/studio/requests" : `/studio/requests?tab=${t}`}
              className={cn(
                "rounded-full border px-3 py-1.5 text-sm transition",
                active ? "border-brand bg-brand-soft font-semibold text-fg" : "border-border text-muted hover:text-fg",
                focusRing,
              )}
            >
              {REQUEST_TABS[t].label} <span className="tabular-nums text-muted">{counts[t]}</span>
            </Link>
          );
        })}
      </div>

      {bookings.length === 0 ? (
        <Panel>
          <p className="text-sm text-muted">{EMPTY[tab]}</p>
        </Panel>
      ) : (
        <ul className="grid gap-4">
          {bookings.map((b) => (
            <li key={b.id}>
              <Panel>
                <BookingSummary booking={b} showDue={tab === "new" || tab === "active"} />
                {tab === "new" && (
                  <div className="mt-4 border-t border-border pt-4">
                    <RespondForm bookingId={b.id} />
                  </div>
                )}
                {tab === "active" && (
                  <Link href="/studio/deliveries" className="mt-4 inline-block text-sm font-semibold text-brand hover:underline">
                    Record & upload →
                  </Link>
                )}
              </Panel>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
