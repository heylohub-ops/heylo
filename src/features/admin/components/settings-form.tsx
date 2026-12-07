"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Field, FormAlert } from "@/components/ui/field";
import { updatePlatformSettings } from "../actions";
import type { PlatformSettings } from "../queries";

export function PlatformSettingsForm({ settings }: { settings: PlatformSettings }) {
  const [state, formAction, pending] = useActionState(updatePlatformSettings, undefined);
  const errors = state?.fieldErrors ?? {};
  const values = state?.values ?? {};

  return (
    <form action={formAction} className="grid max-w-xl gap-4">
      <Field
        label="Default HEYLO commission (%)"
        name="platformFeePct"
        type="number"
        min={0}
        max={100}
        step="0.5"
        required
        defaultValue={values.platformFeePct ?? settings.platformFeePct}
        error={errors.platformFeePct}
        hint="Applied to bookings unless a creator has a custom commission override."
      />

      <Field
        label="Auto-complete window (hours)"
        name="autoCompleteHours"
        type="number"
        min={1}
        max={720}
        required
        defaultValue={values.autoCompleteHours ?? settings.autoCompleteHours}
        error={errors.autoCompleteHours}
        hint="Hours after video delivery before an undisputed order auto-completes."
      />

      <Field
        label="Dispute window (hours)"
        name="disputeWindowHours"
        type="number"
        min={1}
        max={720}
        required
        defaultValue={values.disputeWindowHours ?? settings.disputeWindowHours}
        error={errors.disputeWindowHours}
        hint="Hours after delivery during which a customer can open a dispute."
      />

      {state?.error && <FormAlert>{state.error}</FormAlert>}
      {state?.message && <FormAlert tone="success">{state.message}</FormAlert>}

      <Button type="submit" disabled={pending} className="w-fit">
        {pending ? "Saving…" : "Save platform settings"}
      </Button>
    </form>
  );
}
