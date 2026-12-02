"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { FormAlert, inputClass } from "@/components/ui/field";
import { setAvailability } from "../actions";

export function AvailabilityForm({ accepting, awayUntil }: { accepting: boolean; awayUntil: string | null }) {
  const [state, formAction, pending] = useActionState(setAvailability, undefined);
  const awayDate = awayUntil ? new Date(awayUntil).toLocaleDateString("en-CA", { timeZone: "Asia/Karachi" }) : "";

  return (
    <form action={formAction} className="grid gap-3">
      <p className="text-sm text-fg">
        {accepting ? (
          <>
            You&apos;re <strong>accepting requests</strong>.
          </>
        ) : (
          <>
            Requests are <strong>paused</strong>
            {awayDate && <span className="text-muted"> (until {awayDate})</span>}. Fans can&apos;t book you right now.
          </>
        )}
      </p>
      <input type="hidden" name="accepting" value={String(!accepting)} />
      {accepting && (
        <label className="grid gap-1.5 text-sm font-medium text-fg">
          Pause until (optional, otherwise until you resume)
          <input type="date" name="awayUntil" className={inputClass} min={new Date().toLocaleDateString("en-CA")} />
        </label>
      )}
      {state?.error && <FormAlert>{state.error}</FormAlert>}
      {state?.message && <FormAlert tone="success">{state.message}</FormAlert>}
      <Button type="submit" variant={accepting ? "outline" : "primary"} disabled={pending} className="w-fit">
        {pending ? "Saving…" : accepting ? "Pause requests" : "Start accepting requests"}
      </Button>
    </form>
  );
}
