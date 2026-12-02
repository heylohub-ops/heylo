"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { FormAlert, inputClass } from "@/components/ui/field";
import { respondToBooking } from "../actions";

/** Accept / decline, with an optional reason that's only shown when declining. */
export function RespondForm({ bookingId }: { bookingId: string }) {
  const [state, formAction, pending] = useActionState(respondToBooking, undefined);
  const [declining, setDeclining] = useState(false);

  return (
    <form action={formAction} className="grid gap-3">
      <input type="hidden" name="bookingId" value={bookingId} />
      {declining && (
        <label className="grid gap-1.5 text-sm font-medium text-fg">
          Reason (optional, shown to the fan)
          <textarea name="reason" rows={2} maxLength={500} className={`${inputClass} h-auto py-2`} />
        </label>
      )}
      {state?.error && <FormAlert>{state.error}</FormAlert>}
      {state?.message && <FormAlert tone="success">{state.message}</FormAlert>}
      <div className="flex flex-wrap gap-2">
        {!declining && (
          <Button type="submit" name="decision" value="accept" disabled={pending} className="h-9 px-4">
            {pending ? "Saving…" : "Accept"}
          </Button>
        )}
        {declining ? (
          <>
            <Button type="submit" name="decision" value="decline" variant="outline" disabled={pending} className="h-9 px-4">
              {pending ? "Saving…" : "Confirm decline"}
            </Button>
            <Button variant="outline" onClick={() => setDeclining(false)} disabled={pending} className="h-9 px-4">
              Back
            </Button>
          </>
        ) : (
          <Button variant="outline" onClick={() => setDeclining(true)} disabled={pending} className="h-9 px-4">
            Decline
          </Button>
        )}
      </div>
    </form>
  );
}
