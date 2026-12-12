import type { Metadata } from "next";
import Link from "next/link";
import { Film } from "lucide-react";
import { EmptyState, PageBanner, Panel, SectionLabel } from "@/components/shared/dashboard-ui";
import { buttonClass } from "@/components/ui/button";
import { ClosedRow, CompletedCard, OnTheWayRow, ReadyCard } from "@/features/account/components/delivery-ui";
import { getMyDeliveries } from "@/features/account/queries";

export const metadata: Metadata = {
  title: "Deliveries | HEYLO",
  description: "Watch your delivered videos and follow the ones still being recorded.",
  robots: { index: false, follow: false },
};

export default async function DeliveriesPage() {
  const { ready, onTheWay, completed, closed } = await getMyDeliveries();
  const nothingYet = !ready.length && !onTheWay.length && !completed.length && !closed.length;

  return (
    <>
      <PageBanner
        title="Deliveries"
        subtitle="Watch the videos made for you, and see where every other order is."
        icon={Film}
        tone="violet"
        facts={[
          { label: "Ready", value: ready.length },
          { label: "On the way", value: onTheWay.length },
          { label: "Delivered", value: ready.length + completed.length },
        ]}
      />

      {nothingYet ? (
        <Panel>
          <EmptyState
            title="No deliveries yet"
            action={
              <Link href="/account/orders" className={buttonClass("primary", "h-9 px-3 text-xs")}>
                Place your first order
              </Link>
            }
          >
            When a creator sends your video it appears here, ready to watch, download and share.
          </EmptyState>
        </Panel>
      ) : (
        <div className="grid gap-8">
          {ready.length > 0 && (
            <section>
              <SectionLabel tone="emerald" count={ready.length}>
                Ready to watch
              </SectionLabel>
              <div className="grid gap-4 md:grid-cols-2">
                {ready.map((item) => (
                  <ReadyCard key={item.id} item={item} />
                ))}
              </div>
            </section>
          )}

          <section id="on-the-way" className="scroll-mt-24">
            <SectionLabel tone="amber" count={onTheWay.length}>
              On the way
            </SectionLabel>
            {onTheWay.length ? (
              <div className="grid gap-3">
                {onTheWay.map((order) => (
                  <OnTheWayRow key={order.id} order={order} />
                ))}
              </div>
            ) : (
              <p className="rounded-xl border border-dashed border-border px-4 py-5 text-sm text-muted">
                Nothing is being recorded right now.{" "}
                <Link href="/account/orders" className="font-semibold text-brand hover:underline">
                  Book a new video
                </Link>
              </p>
            )}
          </section>

          {completed.length > 0 && (
            <section>
              <SectionLabel tone="violet" count={completed.length}>
                Completed
              </SectionLabel>
              <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
                {completed.map((item) => (
                  <CompletedCard key={item.id} item={item} />
                ))}
              </div>
            </section>
          )}

          {closed.length > 0 && (
            <section>
              <SectionLabel tone="rose" count={closed.length}>
                Didn&apos;t go through
              </SectionLabel>
              <Panel className="py-2">
                <div className="divide-y divide-border">
                  {closed.map((order) => (
                    <ClosedRow key={order.id} order={order} />
                  ))}
                </div>
              </Panel>
            </section>
          )}
        </div>
      )}
    </>
  );
}
