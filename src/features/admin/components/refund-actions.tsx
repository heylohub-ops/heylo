"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { FormAlert } from "@/components/ui/field";
import { retryRefund } from "../actions";

export function RetryRefundButton({ bookingId, status }: { bookingId: string; status: string }) {
  const [state, formAction, pending] = useActionState(retryRefund, undefined);

  return (
    <form action={formAction} className="flex flex-col items-start gap-1.5 sm:items-end">
      <input type="hidden" name="bookingId" value={bookingId} />
      <Button type="submit" disabled={pending} className="h-8 px-3 text-xs">
        {pending ? "Sending…" : status === "failed" ? "Retry refund" : "Send refund"}
      </Button>
      {state?.error && <FormAlert>{state.error}</FormAlert>}
      {state?.message && <FormAlert tone="success">{state.message}</FormAlert>}
    </form>
  );
}
