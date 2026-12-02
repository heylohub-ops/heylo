import { PageTitle, Panel, formatDate } from "@/components/shared/dashboard-ui";
import { BookingSummary } from "@/features/studio/components/booking-ui";
import { DeliverForm } from "@/features/studio/components/deliver-form";
import { getMyBookings, requireTalent } from "@/features/studio/queries";

export default async function StudioDeliveriesPage() {
  const talent = await requireTalent("/studio/deliveries");
  const [toDeliver, delivered] = await Promise.all([
    getMyBookings(talent.id, ["accepted", "in_progress"]),
    getMyBookings(talent.id, ["delivered", "completed", "disputed"], { withVideos: true }),
  ]);

  return (
    <>
      <PageTitle title="Deliveries" subtitle="Upload the videos you've recorded and look back at what you've delivered." />

      <h2 className="mb-3 text-sm font-semibold text-fg">
        Waiting for your video <span className="tabular-nums text-muted">({toDeliver.length})</span>
      </h2>
      {toDeliver.length === 0 ? (
        <Panel>
          <p className="text-sm text-muted">Nothing to record. Accept a request first and it will appear here.</p>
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

      <h2 className="mb-3 mt-10 text-sm font-semibold text-fg">
        Delivered <span className="tabular-nums text-muted">({delivered.length})</span>
      </h2>
      {delivered.length === 0 ? (
        <Panel>
          <p className="text-sm text-muted">Delivered videos will be listed here.</p>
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
