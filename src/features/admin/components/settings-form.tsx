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
        <legend className="px-1 text-sm font-semibold text-fg">Customer fees &amp; Safepay</legend>

        <Field
          label="HEYLO service fee (%)"
          name="serviceFeePct"
          type="number"
          min={0}
          max={50}
          step="0.5"
          required
          defaultValue={values.serviceFeePct ?? settings.serviceFeePct}
          error={errors.serviceFeePct}
          hint="Added on top of every order, together with Rs 30 (Rs 50 urgent). Returned to the customer if the order is refunded."
        />

        <div className="grid gap-4 sm:grid-cols-3">
          <Field
            label="Safepay fee (%)"
            name="safepayFeePct"
            type="number"
            min={0}
            max={20}
            step="0.1"
            required
            defaultValue={values.safepayFeePct ?? settings.safepayFeePct}
            error={errors.safepayFeePct}
            hint="Domestic cards: 2.9."
          />
          <Field
            label="Safepay fixed fee (PKR)"
            name="safepayFeeFixedPkr"
            type="number"
            min={0}
            max={1000}
            required
            defaultValue={values.safepayFeeFixedPkr ?? settings.safepayFeeFixedPkr}
            error={errors.safepayFeeFixedPkr}
            hint="Per payment: 30."
          />
          <Field
            label="Tax on Safepay fee (%)"
            name="safepayFeeTaxPct"
            type="number"
            min={0}
            max={50}
            step="0.1"
            required
            defaultValue={values.safepayFeeTaxPct ?? settings.safepayFeeTaxPct}
            error={errors.safepayFeeTaxPct}
            hint="Punjab: 16."
          />
        </div>
        <p className="text-xs leading-relaxed text-muted">
          These are added on top of the customer&apos;s price so Safepay&apos;s fee and tax are paid by the customer. On a
          refund, Safepay keeps its fee and tax, so the customer gets back what they paid minus that amount.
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
          <span className="block text-sm font-semibold text-fg">Test payments (no real charge)</span>
          <span className="mt-0.5 block text-xs leading-relaxed text-muted">
            Orders are marked paid at once without going to Safepay. Turn this off at launch, once Safepay keys and the
            webhook are configured.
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
