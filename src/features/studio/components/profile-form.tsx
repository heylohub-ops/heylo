"use client";

import { useActionState } from "react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Field, FieldShell, FormAlert, describedBy, inputClass } from "@/components/ui/field";
import type { Category } from "@/features/auth/queries";
import { updateProfile } from "../actions";
import type { StudioTalent } from "../queries";

export function ProfileForm({ talent, categories }: { talent: StudioTalent; categories: Category[] }) {
  const [state, formAction, pending] = useActionState(updateProfile, undefined);
  const errors = state?.fieldErrors ?? {};
  const values = state?.values ?? {};

  return (
    <form action={formAction} className="grid gap-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <ImageField name="avatar" label="Profile photo" current={talent.avatarUrl} error={errors.avatar} round />
        <ImageField name="cover" label="Cover image" current={talent.coverUrl} error={errors.cover} />
      </div>

      <Field label="Stage name" name="displayName" required defaultValue={values.displayName ?? talent.displayName} error={errors.displayName} />
      <Field
        label="Headline"
        name="headline"
        maxLength={80}
        placeholder="e.g. Actor, Humsafar"
        defaultValue={values.headline ?? talent.headline ?? ""}
        error={errors.headline}
      />

      <FieldShell id="field-bio" label="Bio" error={errors.bio} hint="Tell fans who you are and what they can expect (max 600 characters)">
        <textarea
          id="field-bio"
          name="bio"
          rows={5}
          maxLength={600}
          defaultValue={values.bio ?? talent.bio ?? ""}
          aria-invalid={errors.bio ? true : undefined}
          aria-describedby={describedBy("field-bio", errors.bio, "hint")}
          className={`${inputClass} h-auto py-2.5`}
        />
      </FieldShell>

      <FieldShell id="field-categoryId" label="Category" error={errors.categoryId}>
        <select
          id="field-categoryId"
          name="categoryId"
          required
          defaultValue={values.categoryId ?? talent.categoryId ?? ""}
          aria-invalid={errors.categoryId ? true : undefined}
          aria-describedby={describedBy("field-categoryId", errors.categoryId)}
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
        label="Main social profile"
        name="socialUrl"
        type="url"
        inputMode="url"
        required
        placeholder="https://instagram.com/yourname"
        defaultValue={values.socialUrl ?? talent.socialUrl ?? ""}
        error={errors.socialUrl}
      />

      {state?.error && <FormAlert>{state.error}</FormAlert>}
      {state?.message && <FormAlert tone="success">{state.message}</FormAlert>}
      <Button type="submit" disabled={pending} className="w-fit">
        {pending ? "Saving…" : "Save profile"}
      </Button>
    </form>
  );
}

function ImageField({ name, label, current, error, round }: { name: string; label: string; current: string | null; error?: string; round?: boolean }) {
  const id = `field-${name}`;
  return (
    <FieldShell id={id} label={label} error={error} hint="JPG, PNG or WebP, up to 5 MB">
      {current ? (
        <Image
          src={current}
          alt={`Current ${label.toLowerCase()}`}
          width={round ? 96 : 240}
          height={96}
          className={round ? "size-24 rounded-full border border-border object-cover" : "h-24 w-60 max-w-full rounded-lg border border-border object-cover"}
        />
      ) : (
        <div className={`grid h-24 place-items-center border border-dashed border-border bg-surface-2 text-xs text-muted ${round ? "size-24 rounded-full" : "w-60 max-w-full rounded-lg"}`}>
          None yet
        </div>
      )}
      <input
        id={id}
        name={name}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, error, "hint")}
        className="text-sm text-muted file:mr-3 file:rounded-md file:border file:border-border file:bg-surface file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-fg"
      />
    </FieldShell>
  );
}
