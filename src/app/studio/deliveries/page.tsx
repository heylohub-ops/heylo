import { Film } from "lucide-react";
import { EmptyState, PageBanner, Panel, SectionLabel, formatDate } from "@/components/shared/dashboard-ui";
import { BookingSummary } from "@/features/studio/components/booking-ui";
import { DeliverForm } from "@/features/studio/components/deliver-form";
import { getMyBookings, requireTalent } from "@/features/studio/queries";

export default async function StudioDeliveriesPage() {
  const talent = await requireTalent("/studio/deliveries");
  const [toDeliver, delivered] = await Promise.all([
    getMyBookings(talent.id, ["paid", "accepted", "in_progress"]),
    getMyBookings(talent.id, ["delivered", "completed", "disputed"], { withVideos: true }),
  ]);

  return (
    <>
      <PageBanner title="Deliveries" subtitle="Upload the videos you've recorded and look back at what you've delivered." icon={Film} tone="violet" facts={[{ label: "To record", value: toDeliver.length }, { label: "Delivered", value: delivered.length }]} />

      <SectionLabel tone="amber" count={toDeliver.length}>Waiting for your video</SectionLabel>
      {toDeliver.length === 0 ? (
        <Panel>
          <EmptyState title="Nothing to record">Accept a request first and it will appear here.</EmptyState>
        </Panel>
      ) : (
        <ul className="grid gap-4">
          {toDeliver.map((b) => (
            <li key={b.id}>
              <Panel>
                <BookingSummary booking={b} showDue />
                <div className="mt-4 border-t border-border pt-4">
                  <DeliverForm bookingId={b.id} />
                </div>
              </Panel>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-10" />
      <SectionLabel tone="emerald" count={delivered.length}>Delivered</SectionLabel>
      {delivered.length === 0 ? (
        <Panel>
          <EmptyState title="No deliveries yet">Delivered videos will be listed here.</EmptyState>
        </Panel>
      ) : (
        <ul className="grid gap-4">
          {delivered.map((b) => (
            <li key={b.id}>
              <Panel>
                <BookingSummary booking={b} />
                {b.deliveredAt && <p className="mt-3 text-xs text-muted">Delivered {formatDate(b.deliveredAt)}</p>}
                {b.video?.url && (
                  <video src={b.video.url} controls preload="metadata" className="mt-3 aspect-video w-full max-w-md rounded-lg bg-black" />
                )}
              </Panel>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
