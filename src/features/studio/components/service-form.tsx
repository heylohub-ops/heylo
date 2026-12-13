"use client";

import { useActionState, useState } from "react";
import { Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, FieldShell, FormAlert, describedBy, inputClass } from "@/components/ui/field";
import { cn, formatPKR } from "@/lib/utils";
import { saveService } from "../actions";
import type { StudioService } from "../queries";
import { MIN_SERVICE_PRICE_PKR } from "../schemas";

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
  const [deliveryValue, setDeliveryValue] = useState(
    values.deliveryValue ?? String((urgent ? service?.deliveryMinutes : service?.deliveryHours) ?? (urgent ? 60 : 24)),
  );

  const trimmed = price.trim();
  const priceNum = trimmed === "" ? Number.NaN : Number(trimmed);
  const isFree = trimmed === "0";
  const isOneHourInstant = !urgent && deliveryValue.trim() === "1";
  const earn = Number.isFinite(priceNum) && priceNum > 0 ? Math.round(priceNum * (1 - feePct / 100)) : null;

  function handlePriceChange(nextRaw: string) {
    // Stepping down from 270 drops straight to 0; stepping up from 0 jumps straight to 270.
    if (trimmed === String(MIN_SERVICE_PRICE_PKR) && nextRaw === String(MIN_SERVICE_PRICE_PKR - 1)) {
      setPrice("0");
      return;
    }
    if (trimmed === "0" && nextRaw === "1") {
      setPrice(String(MIN_SERVICE_PRICE_PKR));
      return;
    }
    setPrice(nextRaw);
  }

  function handlePriceKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown" && priceNum === MIN_SERVICE_PRICE_PKR) {
      e.preventDefault();
      setPrice("0");
    } else if (e.key === "ArrowUp" && priceNum === 0) {
      e.preventDefault();
      setPrice(String(MIN_SERVICE_PRICE_PKR));
    }
  }

  function toggleFree() {
    setPrice(isFree ? String(MIN_SERVICE_PRICE_PKR) : "0");
  }

  const priceHint = isFree
    ? "Free — fans can book this video for PKR 0"
    : earn !== null
      ? `You earn ${formatPKR(earn)} after HEYLO's ${feePct}% fee (min PKR ${MIN_SERVICE_PRICE_PKR}, or 0 for free)`
      : `HEYLO keeps ${feePct}% of each booking · Min PKR ${MIN_SERVICE_PRICE_PKR} ($1), or 0 for free`;

  return (
    <form action={formAction} className="grid gap-4">
      <input type="hidden" name="urgent" value={String(urgent)} />

      <div className="grid gap-1.5">
        <div className="flex items-center justify-between gap-2">
          <label htmlFor={`price-${urgent}`} className="text-sm font-medium text-fg">
            Price (PKR)
          </label>
          <button
            type="button"
            onClick={toggleFree}
            aria-pressed={isFree}
            className={cn(
              "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition",
              isFree
                ? "border-brand bg-brand text-white dark:text-slate-950"
                : "border-border bg-surface-2 text-muted hover:border-brand/50 hover:text-fg",
            )}
          >
            {isFree ? "Free (PKR 0) ✓" : "Offer for free"}
          </button>
        </div>

        <FieldShell id={`price-${urgent}`} label="" error={errors.price} hint={priceHint} className="[&>label]:sr-only">
          <input
            id={`price-${urgent}`}
            name="price"
            type="number"
            inputMode="numeric"
            min={0}
            placeholder={`PKR ${MIN_SERVICE_PRICE_PKR}+ or 0 for free`}
            required
            value={price}
            onChange={(e) => handlePriceChange(e.target.value)}
            onKeyDown={handlePriceKeyDown}
            aria-invalid={errors.price ? true : undefined}
            aria-describedby={describedBy(`price-${urgent}`, errors.price, priceHint)}
            className={inputClass}
          />
        </FieldShell>

        {isOneHourInstant && (
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-fg"
          >
            <Zap className="mt-0.5 size-4 shrink-0 text-amber-500" aria-hidden />
            <div>
              <p className="font-semibold">Instant delivery service</p>
              <p className="mt-0.5 text-muted">
                Picking 1 hour marks this as an Instant delivery service (60 minutes) and highlights the 1hr delivery badge for fans.
              </p>
            </div>
          </div>
        )}
      </div>

      <div className="grid gap-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label htmlFor={`delivery-${urgent}`} className="text-sm font-medium text-fg">
            {urgent ? "Delivery time (minutes, 1–60)" : "Delivery time (hours)"}
          </label>
          {!urgent && (
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { h: "1", label: "1h (Instant)" },
                { h: "24", label: "24h (Recommended)" },
                { h: "48", label: "48h" },
                { h: "72", label: "72h" },
              ].map((opt) => (
                <button
                  key={opt.h}
                  type="button"
                  onClick={() => setDeliveryValue(opt.h)}
                  className={cn(
                    "inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition",
                    deliveryValue.trim() === opt.h
                      ? "border-brand bg-brand text-white dark:text-slate-950"
                      : "border-border bg-surface-2 text-muted hover:border-brand/50 hover:text-fg",
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}
        </div>

        <FieldShell
          id={`delivery-${urgent}`}
          label=""
          error={errors.deliveryValue}
          hint={
            urgent
              ? "Fast turnaround in minutes (1–60)."
              : "24 hours is recommended for higher fan bookings."
          }
          className="[&>label]:sr-only"
        >
          <input
            id={`delivery-${urgent}`}
            name="deliveryValue"
            type="number"
            inputMode="numeric"
            min={1}
            max={urgent ? 60 : undefined}
            required
            value={deliveryValue}
            onChange={(e) => setDeliveryValue(e.target.value)}
            aria-invalid={errors.deliveryValue ? true : undefined}
            aria-describedby={describedBy(
              `delivery-${urgent}`,
              errors.deliveryValue,
              urgent
                ? "Fast turnaround in minutes (1–60)."
                : "24 hours is recommended for higher fan bookings.",
            )}
            className={inputClass}
          />
        </FieldShell>

        {isOneHourInstant && (
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-fg"
          >
            <Zap className="mt-0.5 size-4 shrink-0 text-amber-500" aria-hidden />
            <div>
              <p className="font-semibold">Instant delivery service</p>
              <p className="mt-0.5 text-muted">
                Picking 1 hour marks this as an Instant delivery service (60 minutes) and highlights the 1hr delivery badge for fans.
              </p>
            </div>
          </div>
        )}
      </div>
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
        {pending
          ? service
            ? "Saving…"
            : "Publishing…"
          : service
            ? "Save changes and Publish"
            : "Publish"}
      </Button>
    </form>
  );
}
