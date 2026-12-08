"use client";

import { Info, MessageCircle, Sparkles } from "lucide-react";
import { Field, TextArea } from "@/components/ui/field";
import { cn } from "@/lib/utils";
import { occasionLabel, TONES, type BookingDraft } from "../models";

const MAX_INSTRUCTIONS = 600;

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
          label="What should they say?"
          name="instructions"
          placeholder={`Tell ${firstName} what you'd love the video to include.\n\nFor example: It's Ayesha's 30th birthday. She's the friend who always plans everyone else's surprises. Please wish her a happy birthday, tease her about turning 30, and remind her about our trip to Hunza.`}
          value={draft.instructions}
          onChange={(event) =>
            update({ instructions: event.target.value.slice(0, MAX_INSTRUCTIONS) })
          }
          maxLength={MAX_INSTRUCTIONS}
          error={errors.instructions}
          hint="Mention the names, the occasion, and anything they'd love to hear."
          rows={7}
        />
        <p className="mt-1.5 text-right text-[11px] text-muted tabular-nums">
          {draft.instructions.length}/{MAX_INSTRUCTIONS}
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label="How do you say their name? (optional)"
          name="pronunciation"
          placeholder="e.g. Aye-sha"
          autoComplete="off"
          maxLength={80}
          value={draft.pronunciation}
          onChange={(event) => update({ pronunciation: event.target.value })}
          hint="Handy if the name is often mispronounced."
        />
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
      </div>

      <div className="flex items-start gap-2 rounded-xl border border-border bg-surface-2/50 p-3.5">
        <Info className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />
        <p className="text-[11px] leading-relaxed text-muted">
          <span className="font-semibold text-fg">Tip:</span> one specific memory makes the whole video land. You can
          message support from your order page if you need to change the brief after placing it.
        </p>
      </div>

      <p className="flex items-center gap-1.5 text-[11px] text-muted">
        <Sparkles className="size-3.5 text-gold" aria-hidden />
        Your brief stays private between you, {firstName} and HEYLO support.
      </p>
    </div>
  );
}
