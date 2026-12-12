"use client";

import { MessageCircle, Sparkles } from "lucide-react";
import { Field, TextArea } from "@/components/ui/field";
import { cn } from "@/lib/utils";
import { MAX_INSTRUCTIONS, occasionLabel, TONES, type BookingDraft } from "../models";

export function MessageStep({
  draft,
  errors,
  update,
  firstName,
}: {
  draft: BookingDraft;
  errors: Record<string, string>;
  update: (patch: Partial<BookingDraft>) => void;
  firstName: string;
}) {
  const recipient = draft.recipientName.trim();

  return (
    <div className="space-y-7">
      <div className="flex items-start gap-3 rounded-xl border border-brand/20 bg-brand-soft/30 p-3.5">
        <MessageCircle className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />
        <div>
          <p className="text-xs font-semibold text-fg">
            Writing for {recipient || "someone special"}
            {draft.occasion ? ` · ${occasionLabel(draft.occasion)}` : ""}
          </p>
          <p className="mt-0.5 text-[11px] leading-relaxed text-muted">
            {firstName} reads every brief personally. Names, inside jokes and one specific memory go a long way.
          </p>
        </div>
      </div>

      <fieldset>
        <legend className="text-sm font-bold text-fg">Pick a tone</legend>
        <p className="mt-1 text-xs text-muted">Your star will match the energy you choose.</p>
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {TONES.map(({ id, label, hint, icon: Icon }) => {
            const checked = draft.tone === id;
            return (
              <label key={id} className="cursor-pointer">
                <input
                  type="radio"
                  name="tone"
                  value={id}
                  checked={checked}
                  onChange={() => update({ tone: id })}
                  className="peer sr-only"
                />
                <span
                  className={cn(
                    "flex h-full flex-col items-start gap-1 rounded-xl border p-3 text-left transition hover:border-brand/50 peer-focus-visible:ring-2 peer-focus-visible:ring-brand peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-bg",
                    checked ? "border-brand bg-brand-soft/40" : "border-border bg-surface",
                  )}
                >
                  <Icon className={cn("size-4", checked ? "text-brand" : "text-muted")} aria-hidden />
                  <span className="text-xs font-bold text-fg">{label}</span>
                  <span className="text-[10px] leading-snug text-muted">{hint}</span>
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <div>
        <TextArea
          label="Instructions for creator"
          name="instructions"
          placeholder={`Tell ${firstName} what you'd love the video to include.\n\nFor example: It's Ayesha's 30th. Tease her about it and mention our Hunza trip.`}
          value={draft.instructions}
          onChange={(event) =>
            update({ instructions: event.target.value.slice(0, MAX_INSTRUCTIONS) })
          }
          maxLength={MAX_INSTRUCTIONS}
          error={errors.instructions}
          hint="Mention the names, the occasion, and anything they'd love to hear."
          rows={5}
        />
        <p className="mt-1.5 text-right text-[11px] text-muted tabular-nums">
          {draft.instructions.length}/{MAX_INSTRUCTIONS}
        </p>
      </div>

      <Field
        label="Anything to avoid? (optional)"
        name="avoid"
        placeholder="e.g. No mention of the surprise party"
        autoComplete="off"
        maxLength={120}
        value={draft.avoid}
        onChange={(event) => update({ avoid: event.target.value })}
        hint="Topics, names or jokes to leave out."
      />

      <p className="flex items-center gap-1.5 text-[11px] text-muted">
        <Sparkles className="size-3.5 text-gold" aria-hidden />
        Your brief stays private between you, {firstName} and HEYLO support.
      </p>
    </div>
  );
}
