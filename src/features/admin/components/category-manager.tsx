"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Field, FormAlert } from "@/components/ui/field";
import { saveCategory, toggleCategoryActive } from "../actions";
import type { AdminCategory } from "../queries";

export function CategoryForm({ category }: { category?: AdminCategory }) {
  const [state, formAction, pending] = useActionState(saveCategory, undefined);
  const errors = state?.fieldErrors ?? {};
  const values = state?.values ?? {};

  return (
    <form action={formAction} className="grid gap-3">
      {category && <input type="hidden" name="id" value={category.id} />}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Field
          label="Name"
          name="name"
          required
          defaultValue={values.name ?? category?.name ?? ""}
          placeholder="e.g. Musicians"
          error={errors.name}
        />
        <Field
          label="Slug"
          name="slug"
          required
          defaultValue={values.slug ?? category?.slug ?? ""}
          placeholder="e.g. musicians"
          error={errors.slug}
        />
        <Field
          label="Icon (Lucide name)"
          name="icon"
          defaultValue={values.icon ?? category?.icon ?? ""}
          placeholder="e.g. mic"
          error={errors.icon}
        />
        <Field
          label="Sort order"
          name="sortOrder"
          type="number"
          min={0}
          required
          defaultValue={values.sortOrder ?? category?.sortOrder ?? 10}
          error={errors.sortOrder}
        />
      </div>

      <Field
        label="Description"
        name="description"
        defaultValue={values.description ?? category?.description ?? ""}
        placeholder="Short summary for this category"
        error={errors.description}
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="inline-flex items-center gap-2 text-sm font-medium text-fg">
          <input
            type="checkbox"
            name="active"
            defaultChecked={category ? category.active : true}
            className="size-4 accent-[var(--brand)]"
          />
          Active (visible on site)
        </label>
        <Button type="submit" disabled={pending} className="h-9 px-4 text-xs">
          {pending ? "Saving…" : category ? "Save category" : "Add category"}
        </Button>
      </div>

      {state?.error && <FormAlert>{state.error}</FormAlert>}
      {state?.message && <FormAlert tone="success">{state.message}</FormAlert>}
    </form>
  );
}

export function CategoryToggleForm({ category }: { category: AdminCategory }) {
  return (
    <form action={toggleCategoryActive}>
      <input type="hidden" name="id" value={category.id} />
      <input type="hidden" name="active" value={String(!category.active)} />
      <Button type="submit" variant="outline" className="h-8 px-3 text-xs">
        {category.active ? "Deactivate" : "Activate"}
      </Button>
    </form>
  );
}
