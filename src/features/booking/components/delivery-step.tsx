"use client";

import { CalendarDays, Clock, Info, Mail, ShieldCheck, Zap } from "lucide-react";
import { Field } from "@/components/ui/field";
import { cn } from "@/lib/utils";
import { formatISODate, type BookingDraft } from "../models";

function addDays(iso: string, days: number): string {
  const [year, month, day] = iso.split("-").map(Number);
  if (!year || !month || !day) return "";
  const date = new Date(year, month - 1, day, 12);
  date.setDate(date.getDate() + days);
  const nextMonth = String(date.getMonth() + 1).padStart(2, "0");
  const nextDay = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${nextMonth}-${nextDay}`;
}

export function DeliveryStep({
  draft,
  errors,
  update,
  earliestDate,
  deliveryHours,
  firstName,
  urgentAvailable,
}: {
  draft: BookingDraft;
  errors: Record<string, string>;
  update: (patch: Partial<BookingDraft>) => void;
  earliestDate: string;
  deliveryHours: number;
  firstName: string;
  urgentAvailable: boolean;
}) {
  const suggestions = earliestDate
    ? [
        { label: "Earliest", value: earliestDate, hint: formatISODate(earliestDate) },
        { label: "+3 days", value: addDays(earliestDate, 3), hint: formatISODate(addDays(earliestDate, 3)) },
        { label: "+1 week", value: addDays(earliestDate, 7), hint: formatISODate(addDays(earliestDate, 7)) },
      ]
    : [];

  return (
    <div className="space-y-7">
      <div>
        <div className="flex items-center gap-2">
          <span className="grid size-8 place-items-center rounded-full bg-brand-soft/60 text-brand">
            <CalendarDays className="size-4" aria-hidden />
          </span>
          <div>
            <p className="text-sm font-bold text-fg">When do you need it?</p>
            <p className="text-[11px] text-muted">
              {firstName} needs at least {deliveryHours} hours to record and deliver.
            </p>
          </div>
        </div>

        {suggestions.length > 0 && (
          <div className="mt-4 grid grid-cols-3 gap-2">
            {suggestions.map((suggestion) => {
              const checked = draft.deliveryDate === suggestion.value;
              return (
                <button
                  key={suggestion.label}
                  type="button"
                  onClick={() => update({ deliveryDate: suggestion.value })}
                  aria-pressed={checked}
                  className={cn(
                    "rounded-xl border p-2.5 text-left transition hover:border-brand/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-bg",
                    checked ? "border-brand bg-brand-soft/40" : "border-border bg-surface",
                  )}
                >
                  <span className={cn("block text-xs font-bold", checked ? "text-brand" : "text-fg")}>
                    {suggestion.label}
                  </span>
                  <span className="mt-0.5 block truncate text-[10px] text-muted">{suggestion.hint}</span>
                </button>
              );
            })}
          </div>
        )}

        <div className="mt-4">
          <Field
            label="Delivery date"
            name="deliveryDate"
            type="date"
            min={earliestDate || undefined}
            value={draft.deliveryDate}
            onChange={(event) => update({ deliveryDate: event.target.value })}
            error={errors.deliveryDate}
            hint={earliestDate ? `Earliest available: ${formatISODate(earliestDate)}` : undefined}
          />
        </div>
      </div>

      <div>
        <div className="flex items-center gap-2">
          <span className="grid size-8 place-items-center rounded-full bg-brand-soft/60 text-brand">
            <Mail className="size-4" aria-hidden />
          </span>
          <div>
            <p className="text-sm font-bold text-fg">Where should we send it?</p>
            <p className="text-[11px] text-muted">Your receipt and private video link go here.</p>
          </div>
        </div>
        <div className="mt-4">
          <Field
            label="Your email"
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={draft.email}
            onChange={(event) => update({ email: event.target.value })}
            error={errors.email}
            hint="We'll only use it for this order and delivery updates."
          />
        </div>
      </div>

      <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-border bg-surface p-4">
        <input
          type="checkbox"
          name="allowShare"
          checked={draft.allowShare}
          onChange={(event) => update({ allowShare: event.target.checked })}
          className="mt-0.5 size-4 accent-[var(--brand)]"
        />
        <span>
          <span className="flex items-center gap-1.5 text-xs font-semibold text-fg">
            <ShieldCheck className="size-3.5 text-brand" aria-hidden />
            Let {firstName} share this as a sample
          </span>
          <span className="mt-0.5 block text-[11px] leading-relaxed text-muted">
            Off by default. The video stays private to you and your recipient unless you opt in.
          </span>
        </span>
      </label>

      <div className="rounded-xl border border-border bg-surface-2/50 p-4">
        <p className="flex items-center gap-1.5 text-xs font-semibold text-fg">
          <Clock className="size-3.5 text-brand" aria-hidden />
          A note on timing
        </p>
        <p className="mt-1 text-[11px] leading-relaxed text-muted">
          The delivery date is when your video should land in your inbox. Stars often deliver early — you&apos;ll get an
          email the moment it&apos;s ready.
        </p>
        {urgentAvailable && (
          <p className="mt-2 flex items-center gap-1.5 text-[11px] font-medium text-gold">
            <Zap className="size-3.5" aria-hidden />
            {firstName} also offers 1-hour delivery on urgent requests.
          </p>
        )}
      </div>

      <div className="flex items-start gap-2 rounded-xl border border-border bg-surface-2/50 p-3.5">
        <Info className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />
        <p className="text-[11px] leading-relaxed text-muted">
          Need it for a specific morning? Add that detail to your brief on the previous step and {firstName} will do
          their best to work around it.
        </p>
      </div>
    </div>
  );
}
