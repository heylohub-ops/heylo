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
    <form action={formAction} className="grid max-w-2xl gap-5">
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

      <div className="grid gap-4 sm:grid-cols-2">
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
          hint="Hours after delivery during which a customer can report an issue."
        />
      </div>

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
        hint="Added on top of every order, together with Rs 30 (Rs 50 urgent)."
      />

      <fieldset className="grid gap-4 rounded-xl border border-border p-4">
        <legend className="px-1 text-sm font-semibold text-fg">Receiving payment accounts (shown to customers)</legend>
        <p className="text-xs leading-relaxed text-muted">
          When a creator accepts an order request, customers see these JazzCash, Easypaisa, and Bank details to deposit
          payment and upload their Transaction ID &amp; screenshot.
        </p>

        <div className="grid gap-3 rounded-lg border border-border/70 bg-surface-2/40 p-3.5 sm:grid-cols-2">
          <p className="text-xs font-bold uppercase tracking-wider text-muted sm:col-span-2">JazzCash</p>
          <Field
            label="Account title"
            name="jazzcashAccountTitle"
            defaultValue={values.jazzcashAccountTitle ?? settings.jazzcashAccountTitle}
            error={errors.jazzcashAccountTitle}
            placeholder="e.g. Muhammad Waleed"
          />
          <Field
            label="JazzCash number"
            name="jazzcashAccountNumber"
            defaultValue={values.jazzcashAccountNumber ?? settings.jazzcashAccountNumber}
            error={errors.jazzcashAccountNumber}
            placeholder="e.g. 03001234567"
          />
        </div>

        <div className="grid gap-3 rounded-lg border border-border/70 bg-surface-2/40 p-3.5 sm:grid-cols-2">
          <p className="text-xs font-bold uppercase tracking-wider text-muted sm:col-span-2">Easypaisa</p>
          <Field
            label="Account title"
            name="easypaisaAccountTitle"
            defaultValue={values.easypaisaAccountTitle ?? settings.easypaisaAccountTitle}
            error={errors.easypaisaAccountTitle}
            placeholder="e.g. Muhammad Waleed"
          />
          <Field
            label="Easypaisa number"
            name="easypaisaAccountNumber"
            defaultValue={values.easypaisaAccountNumber ?? settings.easypaisaAccountNumber}
            error={errors.easypaisaAccountNumber}
            placeholder="e.g. 03451234567"
          />
        </div>

        <div className="grid gap-3 rounded-lg border border-border/70 bg-surface-2/40 p-3.5 sm:grid-cols-2">
          <p className="text-xs font-bold uppercase tracking-wider text-muted sm:col-span-2">Bank Card / Bank Transfer</p>
          <Field
            label="Bank name"
            name="bankName"
            defaultValue={values.bankName ?? settings.bankName}
            error={errors.bankName}
            placeholder="e.g. Meezan Bank"
          />
          <Field
            label="Account title"
            name="bankAccountTitle"
            defaultValue={values.bankAccountTitle ?? settings.bankAccountTitle}
            error={errors.bankAccountTitle}
            placeholder="e.g. HEYLO"
          />
          <Field
            label="Account number"
            name="bankAccountNumber"
            defaultValue={values.bankAccountNumber ?? settings.bankAccountNumber}
            error={errors.bankAccountNumber}
            placeholder="e.g. 01234567890123"
          />
          <Field
            label="IBAN (optional)"
            name="bankIban"
            defaultValue={values.bankIban ?? settings.bankIban}
            error={errors.bankIban}
            placeholder="e.g. PK00MEZN0000000000000000"
          />
        </div>

        <Field
          label="Deposit note (optional)"
          name="manualPaymentNote"
          defaultValue={values.manualPaymentNote ?? settings.manualPaymentNote}
          error={errors.manualPaymentNote}
          placeholder="e.g. Please write your order reference (HL-...) in the transfer remarks."
        />
      </fieldset>

      {state?.error && <FormAlert>{state.error}</FormAlert>}
      {state?.message && <FormAlert tone="success">{state.message}</FormAlert>}

      <Button type="submit" disabled={pending} className="w-fit">
        {pending ? "Saving…" : "Save platform settings"}
      </Button>
    </form>
  );
}
