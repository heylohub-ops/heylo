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

      <fieldset className="grid gap-4 rounded-xl border border-border p-4">
        <legend className="px-1 text-sm font-semibold text-fg">Customer fees &amp; wallet</legend>

        <Field
          label="Service fee (%)"
          name="serviceFeePct"
          type="number"
          min={0}
          max={50}
          step="0.5"
          required
          defaultValue={values.serviceFeePct ?? settings.serviceFeePct}
          error={errors.serviceFeePct}
          hint="Added on top of every order and paid by the customer from their wallet. Kept by HEYLO, including when an order is refunded."
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="Top-up processing fee (%)"
            name="topupFeePct"
            type="number"
            min={0}
            max={20}
            step="0.1"
            required
            defaultValue={values.topupFeePct ?? settings.topupFeePct}
            error={errors.topupFeePct}
            hint="Should match Safepay's rate."
          />
          <Field
            label="Top-up processing fee (PKR, fixed)"
            name="topupFeeFixedPkr"
            type="number"
            min={0}
            max={1000}
            required
            defaultValue={values.topupFeeFixedPkr ?? settings.topupFeeFixedPkr}
            error={errors.topupFeeFixedPkr}
            hint="Per top-up, on top of the %."
          />
          <Field
            label="Minimum top-up (PKR)"
            name="minTopupPkr"
            type="number"
            min={1}
            required
            defaultValue={values.minTopupPkr ?? settings.minTopupPkr}
            error={errors.minTopupPkr}
          />
          <Field
            label="Maximum top-up (PKR)"
            name="maxTopupPkr"
            type="number"
            min={1}
            required
            defaultValue={values.maxTopupPkr ?? settings.maxTopupPkr}
            error={errors.maxTopupPkr}
          />
        </div>
        <p className="text-xs leading-relaxed text-muted">
          The customer pays the processing fee on top, so their wallet gets exactly the amount they chose.
        </p>
      </fieldset>

      <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-border bg-surface p-4">
        <input
          type="checkbox"
          name="testPaymentsEnabled"
          defaultChecked={settings.testPaymentsEnabled}
          className="mt-0.5 size-4 accent-[var(--brand)]"
        />
        <span>
          <span className="block text-sm font-semibold text-fg">Test top-ups (no real charge)</span>
          <span className="mt-0.5 block text-xs leading-relaxed text-muted">
            Wallet top-ups are credited instantly without going to Safepay. Turn this off at launch, once Safepay keys
            and the webhook are configured.
          </span>
        </span>
      </label>

      {state?.error && <FormAlert>{state.error}</FormAlert>}
      {state?.message && <FormAlert tone="success">{state.message}</FormAlert>}

      <Button type="submit" disabled={pending} className="w-fit">
        {pending ? "Saving…" : "Save platform settings"}
      </Button>
    </form>
  );
}
