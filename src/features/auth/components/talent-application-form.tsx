"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Field, FieldShell, FormAlert, describedBy, inputClass } from "@/components/ui/field";
import { submitTalentApplication } from "../actions";
import type { Category } from "../queries";

export function TalentApplicationForm({ categories, defaultName }: { categories: Category[]; defaultName?: string }) {
  const [state, formAction, pending] = useActionState(submitTalentApplication, undefined);
  const errors = state?.fieldErrors ?? {};
  const values = state?.values ?? {};
  const categoryError = errors.categoryId;

  return (
    <form action={formAction} className="grid gap-4">
      <Field
        label="Stage name"
        name="displayName"
        autoComplete="nickname"
        required
        hint="How fans will see you on HEYLO"
        defaultValue={values.displayName ?? defaultName}
        error={errors.displayName}
      />

      <FieldShell id="field-categoryId" label="Category" error={categoryError}>
        <select
          id="field-categoryId"
          name="categoryId"
          required
          defaultValue={values.categoryId ?? ""}
          aria-invalid={categoryError ? true : undefined}
          aria-describedby={describedBy("field-categoryId", categoryError)}
          className={inputClass}
        >
          <option value="" disabled>
            Choose what you do
          </option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </FieldShell>

      <Field
        label="Headline (optional)"
        name="headline"
        maxLength={80}
        placeholder="e.g. Actor, Humsafar"
        defaultValue={values.headline}
        error={errors.headline}
      />

      <Field
        label="Main social profile"
        name="socialUrl"
        type="url"
        inputMode="url"
        required
        placeholder="https://instagram.com/yourname"
        hint="We use this to confirm it's really you"
        defaultValue={values.socialUrl}
        error={errors.socialUrl}
      />

      {state?.error && <FormAlert>{state.error}</FormAlert>}
      <Button type="submit" disabled={pending} className="w-full">
        {pending ? "Sending…" : "Send application"}
      </Button>
    </form>
  );
}
