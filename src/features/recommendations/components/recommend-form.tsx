"use client";

import { useActionState } from "react";
import { CheckCircle2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, FieldShell, FormAlert, describedBy, inputClass } from "@/components/ui/field";
import type { Category } from "@/data/mock";
import { submitCreatorRecommendation } from "../actions";

export function RecommendCreatorForm({
  categories,
  initialCreatorName = "",
  defaultName = "",
  defaultEmail = "",
}: {
  categories: Category[];
  initialCreatorName?: string;
  defaultName?: string;
  defaultEmail?: string;
}) {
  const [state, formAction, pending] = useActionState(submitCreatorRecommendation, undefined);
  const errors = state?.fieldErrors ?? {};
  const values = state?.values ?? {};

  if (state?.message) {
    return (
      <div className="grid gap-4 rounded-2xl border border-brand/30 bg-brand-soft/40 p-6 text-center">
        <span className="mx-auto grid size-12 place-items-center rounded-full bg-brand/15 text-brand">
          <CheckCircle2 className="size-6" aria-hidden />
        </span>
        <div>
          <h2 className="text-lg font-bold text-fg">Recommendation sent!</h2>
          <p className="mt-1 text-sm text-muted">{state.message}</p>
        </div>
        <div className="flex justify-center">
          <a
            href="/recommend"
            className="inline-flex h-10 items-center gap-2 rounded-md bg-brand px-4 text-sm font-semibold text-white transition hover:bg-brand-strong dark:text-slate-950"
          >
            <Sparkles className="size-4" aria-hidden />
            Recommend another star
          </a>
        </div>
      </div>
    );
  }

  return (
    <form action={formAction} className="grid gap-4">
      <Field
        label="Creator or celebrity name"
        name="creatorName"
        required
        defaultValue={values.creatorName ?? initialCreatorName}
        placeholder="e.g. Mahira Khan, Bilal Maqsood, Irfan Junejo..."
        error={errors.creatorName}
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <FieldShell id="field-categorySlug" label="Category" error={errors.categorySlug}>
          <select
            id="field-categorySlug"
            name="categorySlug"
            defaultValue={values.categorySlug ?? ""}
            aria-describedby={describedBy("field-categorySlug", errors.categorySlug)}
            className={inputClass}
          >
            <option value="">Choose a category (optional)</option>
            {categories.map((cat) => (
              <option key={cat.slug} value={cat.slug}>
                {cat.name}
              </option>
            ))}
            <option value="other">Other</option>
          </select>
        </FieldShell>

        <Field
          label="Social profile or @handle (optional)"
          name="socialHandle"
          defaultValue={values.socialHandle ?? ""}
          placeholder="@username or https://instagram.com/..."
          error={errors.socialHandle}
        />
      </div>

      <FieldShell
        id="field-reason"
        label="Why would they be great on HEYLO? (optional)"
        error={errors.reason}
        hint="Tell us what kind of shout-outs fans would love from them."
      >
        <textarea
          id="field-reason"
          name="reason"
          rows={3}
          maxLength={1000}
          defaultValue={values.reason ?? ""}
          placeholder="e.g. Incredible birthday pep talks, huge cricket following..."
          aria-invalid={errors.reason ? true : undefined}
          aria-describedby={describedBy("field-reason", errors.reason, "hint")}
          className={`${inputClass} h-auto py-2.5`}
        />
      </FieldShell>

      <div className="grid gap-4 border-t border-border pt-4 sm:grid-cols-2">
        <Field
          label="Your name (optional)"
          name="recommenderName"
          defaultValue={values.recommenderName ?? defaultName}
          placeholder="Your name"
          error={errors.recommenderName}
        />
        <Field
          label="Your email (optional)"
          name="recommenderEmail"
          type="email"
          defaultValue={values.recommenderEmail ?? defaultEmail}
          placeholder="Notify me if they join"
          error={errors.recommenderEmail}
        />
      </div>

      {state?.error && <FormAlert tone="error">{state.error}</FormAlert>}

      <div className="flex justify-end pt-1">
        <Button type="submit" disabled={pending}>
          {pending ? "Submitting..." : "Send recommendation"}
        </Button>
      </div>
    </form>
  );
}
