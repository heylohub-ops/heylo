"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Field, FieldShell, FormAlert, describedBy, inputClass } from "@/components/ui/field";
import { createTicket } from "../actions";

export function TicketForm() {
  const [state, formAction, pending] = useActionState(createTicket, undefined);
  const errors = state?.fieldErrors ?? {};
  const values = state?.values ?? {};
  return (
    <form action={formAction} className="grid gap-4">
      <Field label="Subject" name="subject" maxLength={120} required defaultValue={values.subject} error={errors.subject} />
      <FieldShell id="field-body" label="How can we help?" error={errors.body}>
        <textarea
          id="field-body"
          name="body"
          rows={5}
          maxLength={2000}
          required
          defaultValue={values.body}
          aria-invalid={errors.body ? true : undefined}
          aria-describedby={describedBy("field-body", errors.body)}
          className={`${inputClass} h-auto py-2.5`}
        />
      </FieldShell>
      {state?.error && <FormAlert>{state.error}</FormAlert>}
      {state?.message && <FormAlert tone="success">{state.message}</FormAlert>}
      <Button type="submit" disabled={pending} className="w-fit">
        {pending ? "Sending…" : "Send"}
      </Button>
    </form>
  );
}
