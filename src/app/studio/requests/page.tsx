import Link from "next/link";
import { Inbox } from "lucide-react";
import { EmptyState, PageBanner, Panel } from "@/components/shared/dashboard-ui";
import { Stagger, StaggerItem } from "@/components/shared/motion-ui";
import { RequestTabs } from "@/features/studio/components/request-tabs";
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
      <PageBanner title="Requests" subtitle="Accept the requests you want to do, then record and deliver your video." icon={Inbox} tone="rose" facts={[{ label: "New", value: counts.new }, { label: "To deliver", value: counts.active }, { label: "Delivered", value: counts.done }, { label: "Rejected", value: counts.rejected }]} />

      <RequestTabs
        active={tab}
        tabs={TABS.map((t) => ({ key: t, label: REQUEST_TABS[t].label, count: counts[t], href: t === "new" ? "/studio/requests" : `/studio/requests?tab=${t}` }))}
      />

      {bookings.length === 0 ? (
        <Panel>
          <EmptyState title="Nothing here">{EMPTY[tab]}</EmptyState>
        </Panel>
      ) : (
        <Stagger className="grid gap-4">
          {bookings.map((b) => (
            <StaggerItem key={b.id}>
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
            </StaggerItem>
          ))}
        </Stagger>
      )}
    </>
  );
}
