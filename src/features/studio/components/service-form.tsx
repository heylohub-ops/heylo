"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, FormAlert } from "@/components/ui/field";
import { formatPKR } from "@/lib/utils";
import { saveService } from "../actions";
import type { StudioService } from "../queries";

export function ServiceForm({
  urgent,
  service,
  feePct,
}: {
  urgent: boolean;
  service: StudioService | null;
  feePct: number;
}) {
  const [state, formAction, pending] = useActionState(saveService, undefined);
  const errors = state?.fieldErrors ?? {};
  const values = state?.values ?? {};
  const [price, setPrice] = useState(values.price ?? (service ? String(service.price) : ""));

  const priceNum = Number(price);
  const earn = Number.isFinite(priceNum) && priceNum > 0 ? Math.round(priceNum * (1 - feePct / 100)) : null;

  return (
    <form action={formAction} className="grid gap-4">
      <input type="hidden" name="urgent" value={String(urgent)} />
      <Field
        label="Price (PKR)"
        name="price"
        id={`price-${urgent}`}
        type="number"
        inputMode="numeric"
        min={100}
        required
        value={price}
        onChange={(e) => setPrice(e.target.value)}
        error={errors.price}
        hint={earn !== null ? `You earn ${formatPKR(earn)} after HEYLO's ${feePct}% fee` : `HEYLO keeps ${feePct}% of each booking`}
      />
      <Field
        label={urgent ? "Delivery time (minutes, 1–60)" : "Delivery time (hours)"}
        name="deliveryValue"
        id={`delivery-${urgent}`}
        type="number"
        inputMode="numeric"
        min={1}
        max={urgent ? 60 : undefined}
        required
        defaultValue={values.deliveryValue ?? (urgent ? service?.deliveryMinutes : service?.deliveryHours) ?? (urgent ? 60 : 72)}
        error={errors.deliveryValue}
      />
      <Field
        label="Daily limit (optional)"
        name="dailyLimit"
        id={`limit-${urgent}`}
        type="number"
        inputMode="numeric"
        min={1}
        defaultValue={values.dailyLimit ?? service?.dailyLimit ?? ""}
        hint="Max bookings you'll take per day. Leave empty for no limit."
        error={errors.dailyLimit}
      />
      <label className="flex items-center gap-2 text-sm font-medium text-fg">
        <input type="checkbox" name="active" defaultChecked={service?.active ?? true} className="size-4 accent-[var(--brand)]" />
        Offer this service to fans
      </label>

      {state?.error && <FormAlert>{state.error}</FormAlert>}
      {state?.message && <FormAlert tone="success">{state.message}</FormAlert>}
      <Button type="submit" disabled={pending} className="w-fit">
        {pending ? "Saving…" : service ? "Save changes" : "Create service"}
      </Button>
    </form>
  );
}
