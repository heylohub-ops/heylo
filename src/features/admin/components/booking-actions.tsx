"use client";

import { useActionState, useState } from "react";
import { CheckCircle2, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormAlert, inputClass } from "@/components/ui/field";
import type { BookingStatus } from "@/features/studio/queries";
import { reviewPaymentProof, updateBookingStatus } from "../actions";

export function AdminPaymentReviewForm({ bookingId }: { bookingId: string }) {
  const [state, formAction, pending] = useActionState(reviewPaymentProof, undefined);
  const [rejecting, setRejecting] = useState(false);

  return (
    <form action={formAction} className="grid gap-3 rounded-xl border border-sky-500/30 bg-sky-500/5 p-3.5">
      <input type="hidden" name="bookingId" value={bookingId} />

      {rejecting && (
        <label className="grid gap-1 text-xs font-medium text-fg">
          Reason for rejection (shown to the customer)
          <input
            type="text"
            name="reason"
            maxLength={500}
            placeholder="e.g. Transaction ID doesn't match or screenshot is unreadable"
            className={inputClass}
          />
        </label>
      )}

      {state?.error && <FormAlert>{state.error}</FormAlert>}
      {state?.message && <FormAlert tone="success">{state.message}</FormAlert>}

      <div className="flex flex-wrap gap-2">
        {!rejecting && (
          <Button type="submit" name="decision" value="approve" disabled={pending} className="h-8 gap-1.5 px-3 text-xs">
            <CheckCircle2 className="size-3.5" aria-hidden />
            {pending ? "Approving…" : "Approve payment"}
          </Button>
        )}
        {rejecting ? (
          <>
            <Button
              type="submit"
              name="decision"
              value="reject"
              variant="outline"
              disabled={pending}
              className="h-8 border-red-500/40 px-3 text-xs text-red-600 hover:bg-red-500/10 dark:text-red-400"
            >
              {pending ? "Rejecting…" : "Confirm reject"}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => setRejecting(false)}
              disabled={pending}
              className="h-8 px-3 text-xs"
            >
              Back
            </Button>
          </>
        ) : (
          <Button
            type="button"
            variant="outline"
            onClick={() => setRejecting(true)}
            disabled={pending}
            className="h-8 gap-1.5 border-red-500/40 px-3 text-xs text-red-600 hover:bg-red-500/10 dark:text-red-400"
          >
            <XCircle className="size-3.5" aria-hidden />
            Reject proof
          </Button>
        )}
      </div>
    </form>
  );
}

export function AdminBookingActions({
  bookingId,
  status,
}: {
  bookingId: string;
  status: BookingStatus;
}) {
  const [state, formAction, pending] = useActionState(updateBookingStatus, undefined);

  const canComplete = status === "delivered" || status === "disputed";
  const canDispute = status === "delivered";
  const canCancel = ["requested", "pending_payment", "payment_under_review", "paid", "accepted", "in_progress"].includes(status);
  const canRefund = ["paid", "accepted", "in_progress", "declined", "expired", "cancelled", "disputed"].includes(status);

  return (
    <form action={formAction} className="grid gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <input type="hidden" name="bookingId" value={bookingId} />
        <input
          type="text"
          name="note"
          maxLength={500}
          placeholder="Optional internal admin note…"
          className={`${inputClass} min-w-[220px] flex-1`}
        />
        <Button type="submit" name="action" value="note" variant="outline" disabled={pending} className="h-9 px-3 text-xs">
          Add note
        </Button>
      </div>

      {(canComplete || canDispute || canCancel || canRefund) && (
        <div className="flex flex-wrap gap-2">
          {canComplete && (
            <Button type="submit" name="action" value="complete" disabled={pending} className="h-8 px-3 text-xs">
              {status === "disputed" ? "Side with creator (Complete)" : "Mark completed"}
            </Button>
          )}
          {canDispute && (
            <Button
              type="submit"
              name="action"
              value="dispute"
              variant="outline"
              disabled={pending}
              className="h-8 px-3 text-xs"
            >
              Mark disputed
            </Button>
          )}
          {canCancel && (
            <Button
              type="submit"
              name="action"
              value="cancel"
              variant="outline"
              disabled={pending}
              className="h-8 px-3 text-xs"
            >
              Cancel booking
            </Button>
          )}
          {canRefund && (
            <Button
              type="submit"
              name="action"
              value="refund"
              variant="outline"
              disabled={pending}
              className="h-8 border-red-500/40 px-3 text-xs text-red-600 hover:bg-red-500/10 dark:text-red-400"
            >
              {status === "disputed"
                ? "Side with customer (Mark refunded)"
                : ["paid", "accepted", "in_progress"].includes(status)
                  ? "Cancel & Mark refunded"
                  : "Mark refunded"}
            </Button>
          )}
        </div>
      )}

      {state?.error && <FormAlert>{state.error}</FormAlert>}
      {state?.message && <FormAlert tone="success">{state.message}</FormAlert>}
    </form>
  );
}
