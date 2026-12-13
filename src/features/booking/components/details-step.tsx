"use client";

import { Check, Clock, Sparkles, Zap } from "lucide-react";
import { Field } from "@/components/ui/field";
import type { TalentService } from "@/data/talent-profile";
import { cn, formatServicePrice } from "@/lib/utils";
import { OCCASIONS, type BookingDraft } from "../models";

export function DetailsStep({
  draft,
  services,
  errors,
  update,
}: {
  draft: BookingDraft;
  services: TalentService[];
  errors: Record<string, string>;
  update: (patch: Partial<BookingDraft>) => void;
}) {
  return (
    <div className="space-y-8">
      <fieldset>
        <legend className="text-sm font-bold text-fg">Choose your video</legend>
        <p className="mt-1 text-xs text-muted">Every option is recorded personally by your star.</p>
        <div className="mt-3 grid gap-3">
          {services.map((service) => {
            const checked = draft.serviceId === service.id;
            return (
              <label key={service.id} className="relative cursor-pointer">
                <input
                  type="radio"
                  name="serviceId"
                  value={service.id}
                  checked={checked}
                  onChange={() => update({ serviceId: service.id })}
                  className="peer sr-only"
                />
                <span
                  className={cn(
                    "block rounded-2xl p-4 transition peer-focus-visible:ring-2 peer-focus-visible:ring-brand peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-bg",
                    service.isUrgent
                      ? cn("instant-card", checked && "ring-4 ring-orange-500/35")
                      : cn("border bg-surface hover:border-brand/50", checked ? "border-brand ring-2 ring-brand/25" : "border-border"),
                  )}
                >
                  {service.isUrgent && (
                    <span className="mb-2.5 inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-widest text-white shadow-md">
                      <Zap className="instant-bolt size-3 fill-current" aria-hidden />
                      Instant
                    </span>
                  )}
                  <span className="flex items-start gap-3">
                    <span
                      aria-hidden
                      className={cn(
                        "mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border",
                        checked ? "border-brand bg-brand" : "border-border bg-bg",
                      )}
                    >
                      {checked && <Check className="size-3 text-white dark:text-slate-950" />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-fg">{service.name}</span>
                        {service.popular && (
                          <span className="rounded-full bg-brand px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white dark:text-slate-950">
                            Most booked
                          </span>
                        )}
                      </span>
                      <span className="mt-1 block text-xs leading-relaxed text-muted">{service.description}</span>
                      <span className="mt-2 flex flex-wrap gap-x-3 gap-y-1">
                        {service.includes.map((item) => (
                          <span key={item} className="inline-flex items-center gap-1 text-[11px] text-muted">
                            <Check className="size-3 text-brand" aria-hidden />
                            {item}
                          </span>
                        ))}
                      </span>
                    </span>
                    <span className="shrink-0 text-right">
                      <span className="block text-sm font-extrabold text-fg tabular-nums">
                        {formatServicePrice(service.price)}
                      </span>
                      <span className="mt-0.5 flex items-center justify-end gap-1 text-[11px] text-muted">
                        <Clock className="size-3" aria-hidden />
                        {service.deliveryHours}h
                      </span>
                    </span>
                  </span>
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <fieldset id="occasion-group" aria-describedby={errors.occasion ? "occasion-error" : undefined}>
        <legend className="text-sm font-bold text-fg">What&apos;s the occasion?</legend>
        <p className="mt-1 text-xs text-muted">This helps your star set the right tone.</p>
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {OCCASIONS.map(({ id, label, icon: Icon }) => {
            const checked = draft.occasion === id;
            return (
              <label key={id} className="cursor-pointer">
                <input
                  type="radio"
                  name="occasion"
                  value={id}
                  checked={checked}
                  onChange={() => update({ occasion: id })}
                  className="peer sr-only"
                />
                <span
                  className={cn(
                    "flex h-full items-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-semibold transition hover:border-brand/50 peer-focus-visible:ring-2 peer-focus-visible:ring-brand peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-bg",
                    checked
                      ? "border-brand bg-brand-soft/40 text-brand"
                      : "border-border bg-surface text-muted",
                  )}
                >
                  <Icon className="size-4 shrink-0" aria-hidden />
                  {label}
                </span>
              </label>
            );
          })}
        </div>
        {errors.occasion && (
          <p id="occasion-error" role="alert" className="mt-2 text-xs text-red-500">
            {errors.occasion}
          </p>
        )}
      </fieldset>

      <fieldset>
        <legend className="text-sm font-bold text-fg">Who&apos;s it for?</legend>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          <Field
            label="Recipient's name"
            name="recipientName"
            placeholder="e.g. Ayesha"
            autoComplete="off"
            maxLength={60}
            value={draft.recipientName}
            onChange={(event) => update({ recipientName: event.target.value })}
            error={errors.recipientName}
            hint="The name your star will use in the video."
          />
          <Field
            label="From (optional)"
            name="fromName"
            placeholder="e.g. Hamza"
            autoComplete="off"
            maxLength={60}
            value={draft.fromName}
            onChange={(event) => update({ fromName: event.target.value })}
            hint="Leave blank if it's a surprise."
          />
        </div>

        <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-xl border border-border bg-surface-2/40 p-3.5">
          <input
            type="checkbox"
            name="isGift"
            checked={draft.isGift}
            onChange={(event) => update({ isGift: event.target.checked })}
            className="mt-0.5 size-4 accent-[var(--brand)]"
          />
          <span>
            <span className="flex items-center gap-1.5 text-xs font-semibold text-fg">
              <Sparkles className="size-3.5 text-gold" aria-hidden />
              This is a gift
            </span>
            <span className="mt-0.5 block text-[11px] leading-relaxed text-muted">
              We&apos;ll keep the price off the delivery email so the surprise stays intact.
            </span>
          </span>
        </label>
      </fieldset>
    </div>
  );
}
