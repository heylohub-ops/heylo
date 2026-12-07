"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { FormAlert, inputClass } from "@/components/ui/field";
import type { BookingStatus } from "@/features/studio/queries";
import { updateBookingStatus } from "../actions";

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
  const canCancel = ["pending_payment", "paid", "accepted", "in_progress"].includes(status);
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
              Mark completed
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
              {["paid", "accepted", "in_progress"].includes(status) ? "Cancel & Refund" : "Mark refunded"}
            </Button>
          )}
        </div>
      )}

      {state?.error && <FormAlert>{state.error}</FormAlert>}
      {state?.message && <FormAlert tone="success">{state.message}</FormAlert>}
    </form>
  );
}
