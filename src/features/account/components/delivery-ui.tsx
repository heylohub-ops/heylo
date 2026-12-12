import Link from "next/link";
import { Star } from "lucide-react";
import { formatDate } from "@/components/shared/dashboard-ui";
import { OrderTracker } from "@/components/shared/order-tracker";
import { CompleteOrderButton, ReviewOrderForm } from "@/features/orders/components/order-customer-controls";
import { OrderDeliveryActions } from "@/features/orders/components/order-delivery-actions";
import type { OrderSummary } from "@/features/orders/queries";
import { dueLabel } from "@/features/studio/components/booking-ui";
import type { BookingStatus } from "@/features/studio/queries";
import { cn, formatPKR } from "@/lib/utils";
import type { DeliveredItem } from "../queries";
import { CreatorAvatar } from "./order-row";

function VideoFrame({ item }: { item: DeliveredItem }) {
  return item.videoUrl ? (
    <video src={item.videoUrl} controls playsInline preload="metadata" className="aspect-video w-full bg-black" />
  ) : (
    <div className="grid aspect-video w-full place-items-center bg-surface-2 p-4 text-center text-xs text-muted">
      The video is ready, but its link couldn&apos;t be loaded. Open the order to try again.
    </div>
  );
}

function CardHeader({ item, when }: { item: OrderSummary; when: string | null }) {
  return (
    <div className="flex items-center gap-3">
      <CreatorAvatar order={item} size={32} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-fg">{item.talentName}</p>
        <p className="truncate text-xs text-muted">
          {item.occasionLabel} for {item.recipientName}
          {when && ` · ${formatDate(when)}`}
        </p>
      </div>
      <Link href={`/account/orders/${item.id}`} className="shrink-0 text-xs font-semibold text-brand hover:underline">
        Details
      </Link>
    </div>
  );
}

/** A delivered video the fan hasn't confirmed yet: watch, keep, then accept. */
export function ReadyCard({ item }: { item: DeliveredItem }) {
  return (
    <article className="overflow-hidden rounded-2xl border border-emerald-500/40 bg-surface shadow-sm">
      <VideoFrame item={item} />
      <div className="grid gap-3 p-4">
        <CardHeader item={item} when={item.deliveredAt} />
        {item.videoUrl && (
          <OrderDeliveryActions videoUrl={item.videoUrl} refCode={item.refCode} talentName={item.talentName} orderPath={`/account/orders/${item.id}`} compact />
        )}
        <div className="border-t border-border pt-3">
          <p className="mb-2 text-xs text-muted">Happy with it? Accepting completes the order. Something wrong? Open the details to report it.</p>
          <CompleteOrderButton bookingId={item.id} />
        </div>
      </div>
    </article>
  );
}

/** A finished order: the video to rewatch, plus the fan's review or a prompt to leave one. */
export function CompletedCard({ item }: { item: DeliveredItem }) {
  return (
    <article className="overflow-hidden rounded-2xl border border-border bg-surface shadow-sm">
      <VideoFrame item={item} />
      <div className="grid gap-3 p-4">
        <CardHeader item={item} when={item.completedAt ?? item.deliveredAt} />
        {item.videoUrl && (
          <OrderDeliveryActions videoUrl={item.videoUrl} refCode={item.refCode} talentName={item.talentName} orderPath={`/account/orders/${item.id}`} compact />
        )}
        <div className="border-t border-border pt-3">
          {item.review ? (
            <div className="text-sm">
              <p className="flex items-center gap-0.5" aria-label={`You rated ${item.review.rating} out of 5`}>
                {Array.from({ length: 5 }, (_, i) => (
                  <Star key={i} className={cn("size-3.5", i < item.review!.rating ? "fill-gold text-gold" : "text-border")} aria-hidden />
                ))}
              </p>
              {item.review.body && <p className="mt-1 line-clamp-3 text-fg/90">{item.review.body}</p>}
              {item.review.reply && (
                <p className="mt-2 rounded-lg bg-surface-2/70 px-3 py-2 text-xs text-muted">
                  <span className="font-semibold text-brand">{item.talentName} replied: </span>
                  {item.review.reply}
                </p>
              )}
            </div>
          ) : (
            <details className="group">
              <summary className="flex cursor-pointer list-none items-center gap-1.5 text-sm font-semibold text-brand">
                <Star className="size-4" aria-hidden /> Leave a review
              </summary>
              <div className="mt-3">
                <ReviewOrderForm bookingId={item.id} talentName={item.talentName} existing={null} />
              </div>
            </details>
          )}
        </div>
      </div>
    </article>
  );
}

/** An order still on its way, with a step tracker from placed to delivered. Render at request time (uses the clock). */
export function OnTheWayRow({ order }: { order: OrderSummary }) {
  return (
    <article className="rounded-2xl border border-border bg-surface p-4 shadow-sm">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <CreatorAvatar order={order} size={36} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-fg">
            {order.talentName}
            {order.isUrgent && <span className="ml-2 text-xs font-semibold text-amber-700 dark:text-amber-300">Urgent</span>}
          </p>
          <p className="truncate text-xs text-muted">
            {order.occasionLabel} for {order.recipientName} · {formatPKR(order.totalPkr)}
          </p>
        </div>
        <Link href={`/account/orders/${order.id}`} className="text-xs font-semibold text-brand hover:underline">
          Details
        </Link>
      </div>

      <OrderTracker className="mt-4" variant="compact" order={order} creatorName={order.talentName} countdown={dueLabel(order.dueAt)} />
    </article>
  );
}

const CLOSED_TEXT: Partial<Record<BookingStatus, string>> = {
  declined: "Declined by the creator",
  expired: "Expired before it was accepted",
  cancelled: "Cancelled",
  refunded: "Refunded",
  disputed: "Under review by HEYLO support",
};

export function ClosedRow({ order }: { order: OrderSummary }) {
  return (
    <Link
      href={`/account/orders/${order.id}`}
      className="group -mx-2 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg px-2 py-3 text-sm transition hover:bg-surface-2"
    >
      <CreatorAvatar order={order} size={32} />
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium text-fg">{order.talentName}</span>
        <span className="block truncate text-xs text-muted">
          {CLOSED_TEXT[order.status] ?? order.status} · {order.occasionLabel}
        </span>
      </span>
      <span className="text-xs text-muted tabular-nums">{formatDate(order.closedAt ?? order.createdAt)}</span>
      <span className="text-muted transition group-hover:translate-x-0.5 group-hover:text-brand" aria-hidden>
        →
      </span>
    </Link>
  );
}
