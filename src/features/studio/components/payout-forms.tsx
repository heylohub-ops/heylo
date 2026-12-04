"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, FieldShell, FormAlert, describedBy, inputClass } from "@/components/ui/field";
import { formatPKR } from "@/lib/utils";
import { requestPayout, savePayoutAccount } from "../actions";
import { MIN_PAYOUT_PKR, PAYOUT_METHODS } from "../schemas";
import type { PayoutAccount } from "../queries";

export function PayoutAccountForm({ account }: { account: PayoutAccount | null }) {
  const [state, formAction, pending] = useActionState(savePayoutAccount, undefined);
  const errors = state?.fieldErrors ?? {};
  const values = state?.values ?? {};
  const [method, setMethod] = useState<string>(values.method ?? account?.method ?? "bank_transfer");

  return (
    <form action={formAction} className="grid gap-4">
      <FieldShell id="field-method" label="Pay me via" error={errors.method}>
        <select
          id="field-method"
          name="method"
          value={method}
          onChange={(e) => setMethod(e.target.value)}
          aria-describedby={describedBy("field-method", errors.method)}
          className={inputClass}
        >
          {Object.entries(PAYOUT_METHODS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </FieldShell>
      <Field label="Account holder name" name="accountTitle" required defaultValue={values.accountTitle ?? account?.accountTitle ?? ""} error={errors.accountTitle} />
      {method === "bank_transfer" && <Field label="Bank name" name="bankName" defaultValue={values.bankName ?? account?.bankName ?? ""} error={errors.bankName} placeholder="e.g. HBL" />}
      <Field
        label={method === "bank_transfer" ? "IBAN" : method === "raast" ? "Mobile number or IBAN" : "Mobile account number"}
        name="accountNumber"
        required
        inputMode={method === "bank_transfer" ? "text" : "tel"}
        autoComplete="off"
        defaultValue={values.accountNumber ?? account?.accountNumber ?? ""}
        placeholder={method === "bank_transfer" ? "PK36SCBL0000001123456702" : "03XXXXXXXXX"}
        error={errors.accountNumber}
        hint="Only you and HEYLO admins can see this."
      />
      {state?.error && <FormAlert>{state.error}</FormAlert>}
      {state?.message && <FormAlert tone="success">{state.message}</FormAlert>}
      <Button type="submit" disabled={pending} className="w-fit">
        {pending ? "Saving…" : account ? "Update details" : "Save details"}
      </Button>
    </form>
  );
}

export function RequestPayoutForm({ availablePkr, hasAccount }: { availablePkr: number; hasAccount: boolean }) {
  const [state, formAction, pending] = useActionState(requestPayout, undefined);
  const errors = state?.fieldErrors ?? {};
  const canRequest = hasAccount && availablePkr >= MIN_PAYOUT_PKR;

  return (
    <form action={formAction} className="grid gap-3">
      <Field
        label="Amount (PKR)"
        name="amount"
        type="number"
        inputMode="numeric"
        min={MIN_PAYOUT_PKR}
        max={availablePkr}
        required
        disabled={!canRequest}
        defaultValue={state?.values?.amount ?? (canRequest ? availablePkr : "")}
        error={errors.amount}
        hint={
          !hasAccount
            ? "Add your payout details first."
            : availablePkr < MIN_PAYOUT_PKR
              ? `You can request a payout once you have ${formatPKR(MIN_PAYOUT_PKR)} available.`
              : `Available: ${formatPKR(availablePkr)}`
        }
      />
      {state?.error && <FormAlert>{state.error}</FormAlert>}
      {state?.message && <FormAlert tone="success">{state.message}</FormAlert>}
      <Button type="submit" disabled={pending || !canRequest} className="w-fit">
        {pending ? "Requesting…" : "Request payout"}
      </Button>
    </form>
  );
}
