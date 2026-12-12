"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Field, FormAlert } from "@/components/ui/field";
import { adjustWallet } from "../actions";

export function WalletAdjustForm() {
  const [state, formAction, pending] = useActionState(adjustWallet, undefined);
  const errors = state?.fieldErrors ?? {};
  const values = state?.values ?? {};

  return (
    <form action={formAction} className="grid gap-3">
      <Field
        label="Customer email"
        name="email"
        type="email"
        required
        defaultValue={values.email}
        error={errors.email}
      />
      <Field
        label="Amount (PKR)"
        name="amountPkr"
        type="number"
        step="1"
        required
        defaultValue={values.amountPkr}
        error={errors.amountPkr}
        hint="Positive to credit, negative to debit."
      />
      <Field
        label="Reason"
        name="note"
        required
        maxLength={300}
        defaultValue={values.note}
        error={errors.note}
        hint="Shown to the customer in their wallet activity."
      />
      {state?.error && <FormAlert>{state.error}</FormAlert>}
      {state?.message && <FormAlert tone="success">{state.message}</FormAlert>}
      <Button type="submit" disabled={pending} className="w-fit">
        {pending ? "Saving…" : "Apply adjustment"}
      </Button>
    </form>
  );
}
