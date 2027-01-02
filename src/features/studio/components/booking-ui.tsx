import { Gift, Zap } from "lucide-react";
import { OrderTracker } from "@/components/shared/order-tracker";
import { cn, formatPKR } from "@/lib/utils";
import type { BookingStatus, StudioBooking } from "../queries";

const STATUS_LABEL: Record<BookingStatus, string> = {
  requested: "New request",
  pending_payment: "Pay now",
  payment_under_review: "Verifying payment",
  paid: "Paid · To record",
  accepted: "To record",
  in_progress: "In progress",
  delivered: "Delivered",
  completed: "Completed",
  declined: "Rejected",
  expired: "Expired",
  cancelled: "Cancelled",
  refunded: "Refunded",
  disputed: "Reported",
};

const STATUS_STYLE: Partial<Record<BookingStatus, string>> = {
  requested: "border-brand/40 bg-brand-soft text-brand",
  pending_payment: "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300",
  payment_under_review: "border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-sky-300",
  paid: "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  accepted: "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300",
  in_progress: "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300",
  delivered: "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  completed: "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  disputed: "border-red-500/40 bg-red-500/10 text-red-700 dark:text-red-300",
  declined: "border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-300",
  expired: "border-red-500/40 bg-red-500/10 text-red-700 dark:text-red-300",
  cancelled: "border-border bg-surface-2 text-muted",
  refunded: "border-border bg-surface-2 text-muted",
};

export function BookingStatusBadge({ status }: { status: BookingStatus }) {
  return (
    <span className={cn("inline-flex rounded-full border px-2 py-0.5 text-xs font-medium", STATUS_STYLE[status] ?? "border-border bg-surface-2 text-muted")}>
      {STATUS_LABEL[status]}
    </span>
  );
}

/** "Due in 5h 20m" / "Overdue by 2h". Call only from dynamic (request-time) components. */
export function dueLabel(dueAt: string | null) {
  if (!dueAt) return null;
  const diffMin = Math.round((new Date(dueAt).getTime() - Date.now()) / 60_000);
  const abs = Math.abs(diffMin);
  const text = abs >= 1440 ? `${Math.floor(abs / 1440)}d ${Math.floor((abs % 1440) / 60)}h` : abs >= 60 ? `${Math.floor(abs / 60)}h ${abs % 60}m` : `${abs}m`;
  return { text: diffMin >= 0 ? `Due in ${text}` : `Overdue by ${text}`, overdue: diffMin < 0, soon: diffMin >= 0 && diffMin < 120 };
}

/** Request details shared by the Requests and Deliveries pages. */
export function BookingSummary({ booking, showDue }: { booking: StudioBooking; showDue?: boolean }) {
  const due = showDue ? dueLabel(booking.dueAt) : null;
  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <BookingStatusBadge status={booking.status} />
        {booking.isUrgent && (
          <span className="inline-flex items-center gap-1 rounded-full bg-black/80 px-2 py-0.5 text-xs font-semibold text-gold">
            <Zap className="size-3" aria-hidden /> Urgent
          </span>
        )}
        {due && (
          <span className={cn("text-xs font-semibold tabular-nums", due.overdue ? "text-red-600 dark:text-red-400" : due.soon ? "text-amber-700 dark:text-amber-300" : "text-muted")}>
            {due.text}
          </span>
        )}
        <span className="ml-auto text-xs text-muted">{booking.refCode}</span>
      </div>

      <OrderTracker variant="compact" order={booking} creatorName="you" audience="creator" />

      <div>
        <p className="font-semibold text-fg">
          For {booking.recipientName}
          {booking.fromName && <span className="font-normal text-muted"> · from {booking.fromName}</span>}
        </p>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-sm text-muted">
          <span>{booking.occasionLabel}</span>
          {booking.isGift && (
            <span className="inline-flex items-center gap-1">
              <Gift className="size-3.5" aria-hidden /> Gift
            </span>
          )}
          <span>{booking.serviceTitle}</span>
          <span>You earn {formatPKR(booking.earningsPkr)}</span>
        </p>
      </div>

      <p className="whitespace-pre-wrap rounded-md bg-surface-2 p-3 text-sm text-fg">{booking.instructions}</p>
      {booking.allowPublicShare && <p className="text-xs text-muted">The fan allows you to share this video publicly as a sample.</p>}
      {booking.declineReason && <p className="text-xs text-muted">Reason given: {booking.declineReason}</p>}
    </div>
  );
}
