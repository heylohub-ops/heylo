import Image from "next/image";
import Link from "next/link";
import { OrderTracker } from "@/components/shared/order-tracker";
import type { OrderSummary } from "@/features/orders/queries";
import { BookingStatusBadge } from "@/features/studio/components/booking-ui";
import { cn } from "@/lib/utils";

export function CreatorAvatar({ order, size = 36 }: { order: Pick<OrderSummary, "talentAvatarUrl" | "talentName">; size?: number }) {
  return (
    <span className="relative shrink-0 overflow-hidden rounded-full border border-border bg-surface-2" style={{ width: size, height: size }}>
      {order.talentAvatarUrl ? (
        <Image src={order.talentAvatarUrl} alt="" fill sizes={`${size}px`} className="object-cover" />
      ) : (
        <span className="grid size-full place-items-center text-sm font-bold text-muted">{order.talentName.slice(0, 1).toUpperCase()}</span>
      )}
    </span>
  );
}

/** One compact order line for dashboard lists. `aside` goes on the right (a price, a due date, a CTA label). */
export function OrderRow({ order, href, aside, className }: { order: OrderSummary; href?: string; aside?: React.ReactNode; className?: string }) {
  return (
    <Link
      href={href ?? `/account/orders/${order.id}`}
      className={cn("group -mx-2 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-lg px-2 py-3 text-sm transition hover:bg-surface-2", className)}
    >
      <CreatorAvatar order={order} />
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium text-fg">{order.talentName}</span>
        <span className="block truncate text-xs text-muted">
          {order.occasionLabel} for {order.recipientName}
        </span>
        <OrderTracker className="mt-1.5 w-32 sm:w-40" variant="mini" order={order} creatorName={order.talentName} />
      </span>
      <BookingStatusBadge status={order.status} />
      <span className="flex shrink-0 items-center gap-2 sm:gap-3">
        {aside}
        <span className="text-muted transition group-hover:translate-x-0.5 group-hover:text-brand" aria-hidden>
          →
        </span>
      </span>
    </Link>
  );
}
