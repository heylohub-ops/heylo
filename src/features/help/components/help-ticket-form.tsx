"use client";

import { useActionState } from "react";
import { Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, FieldShell, FormAlert, describedBy, inputClass } from "@/components/ui/field";
import { submitHelpTicket } from "../actions";

export function HelpTicketForm({ defaultSubject = "" }: { defaultSubject?: string }) {
  const [state, formAction, pending] = useActionState(submitHelpTicket, undefined);
  const errors = state?.fieldErrors ?? {};
  const values = state?.values ?? {};

  return (
    <form action={formAction} className="grid gap-4">
      <Field
        label="Subject"
        name="subject"
        required
        defaultValue={values.subject ?? defaultSubject}
        placeholder="e.g. Creator application review, suspended account, or order question"
        error={errors.subject}
      />

      <FieldShell id="field-help-body" label="How can we help?" error={errors.body}>
        <textarea
          id="field-help-body"
          name="body"
          rows={5}
          required
          maxLength={2000}
          defaultValue={values.body ?? ""}
          placeholder="Share any relevant details, profile links, or order reference codes (HL-...)..."
          aria-invalid={errors.body ? true : undefined}
          aria-describedby={describedBy("field-help-body", errors.body)}
          className={`${inputClass} h-auto py-2.5`}
        />
      </FieldShell>

      {state?.error && <FormAlert tone="error">{state.error}</FormAlert>}
      {state?.message && <FormAlert tone="success">{state.message}</FormAlert>}

      <div className="flex justify-end">
        <Button type="submit" disabled={pending} className="gap-2">
          <Send className="size-4" aria-hidden />
          {pending ? "Sending..." : "Send to HEYLO support"}
        </Button>
      </div>
    </form>
  );
}
