"use client";

import { useActionState, useState, useTransition } from "react";
import { AlertTriangle, CheckCircle2, LifeBuoy, Star, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, FieldShell, FormAlert, describedBy, inputClass } from "@/components/ui/field";
import { cn } from "@/lib/utils";
import {
  cancelOrderAction,
  completeOrderAction,
  disputeOrderAction,
  submitOrderHelpAction,
  submitOrderReviewAction,
} from "../actions";
import type { OrderReview } from "../queries";

export function CompleteOrderButton({ bookingId }: { bookingId: string }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="flex flex-col items-start gap-2">
      <Button
        type="button"
        disabled={pending}
        onClick={() => {
          setError(null);
          startTransition(async () => {
            const res = await completeOrderAction(bookingId);
            if (res.error) setError(res.error);
          });
        }}
        className="gap-2"
      >
        <CheckCircle2 className="size-4" aria-hidden />
        {pending ? "Completing..." : "Accept video & complete order"}
      </Button>
      {error && <p className="text-xs text-red-500">{error}</p>}
    </div>
  );
}

export function ReviewOrderForm({
  bookingId,
  talentName,
  existing,
}: {
  bookingId: string;
  talentName: string;
  existing: OrderReview | null;
}) {
  const [state, formAction, pending] = useActionState(submitOrderReviewAction, undefined);
  const [rating, setRating] = useState<number>(existing?.rating ?? 5);
  const errors = state?.fieldErrors ?? {};
  const values = state?.values ?? {};

  return (
    <form action={formAction} className="grid gap-4">
      <input type="hidden" name="bookingId" value={bookingId} />
      <input type="hidden" name="rating" value={rating} />

      <div>
        <p className="text-sm font-medium text-fg">Rate your video from {talentName}</p>
        <div className="mt-2 flex items-center gap-1.5" role="radiogroup" aria-label="Star rating">
          {[1, 2, 3, 4, 5].map((value) => {
            const active = value <= rating;
            return (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={rating === value}
                aria-label={`${value} star${value > 1 ? "s" : ""}`}
                onClick={() => setRating(value)}
                className={cn(
                  "grid size-10 place-items-center rounded-lg border transition",
                  active
                    ? "border-amber-400/60 bg-amber-400/15 text-amber-500"
                    : "border-border bg-surface-2 text-muted hover:text-fg",
                )}
              >
                <Star className={cn("size-5", active && "fill-current")} aria-hidden />
              </button>
            );
          })}
          <span className="ml-2 text-xs font-medium text-muted">{rating} / 5</span>
        </div>
        {errors.rating && <p className="mt-1 text-xs text-red-500">{errors.rating}</p>}
      </div>

      <FieldShell id="field-review-body" label="Written review (optional)" error={errors.body}>
        <textarea
          id="field-review-body"
          name="body"
          rows={3}
          maxLength={1000}
          defaultValue={values.body ?? existing?.body ?? ""}
          placeholder={`Tell others what ${talentName}'s video meant to you...`}
          aria-invalid={errors.body ? true : undefined}
          aria-describedby={describedBy("field-review-body", errors.body)}
          className={`${inputClass} h-auto py-2.5`}
        />
      </FieldShell>

      {state?.error && <FormAlert tone="error">{state.error}</FormAlert>}
      {state?.message && <FormAlert tone="success">{state.message}</FormAlert>}

      <div className="flex justify-end">
        <Button type="submit" disabled={pending}>
          {pending ? "Saving..." : existing ? "Update review" : "Submit review"}
        </Button>
      </div>
    </form>
  );
}

export function CancelOrderForm({ bookingId }: { bookingId: string }) {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState(cancelOrderAction, undefined);
  const errors = state?.fieldErrors ?? {};

  if (!open && !state?.message) {
    return (
      <Button type="button" variant="outline" onClick={() => setOpen(true)} className="gap-1.5 text-xs">
        <XCircle className="size-3.5" aria-hidden />
        Cancel order
      </Button>
    );
  }

  return (
    <form action={formAction} className="grid gap-3 rounded-xl border border-border bg-surface-2/60 p-4">
      <input type="hidden" name="bookingId" value={bookingId} />
      <Field
        label="Cancellation reason (optional)"
        name="reason"
        defaultValue={state?.values?.reason ?? ""}
        placeholder="e.g. Dates changed"
        error={errors.reason}
      />
      {state?.error && <FormAlert tone="error">{state.error}</FormAlert>}
      {state?.message && <FormAlert tone="success">{state.message}</FormAlert>}
      <div className="flex flex-wrap justify-end gap-2">
        <Button type="button" variant="outline" onClick={() => setOpen(false)}>
          Keep order
        </Button>
        <Button type="submit" disabled={pending}>
          {pending ? "Cancelling..." : "Confirm cancel"}
        </Button>
      </div>
    </form>
  );
}

export function DisputeOrderForm({ bookingId }: { bookingId: string }) {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState(disputeOrderAction, undefined);
  const errors = state?.fieldErrors ?? {};

  if (!open && !state?.message) {
    return (
      <Button type="button" variant="outline" onClick={() => setOpen(true)} className="gap-1.5 text-xs text-muted hover:text-fg">
        <AlertTriangle className="size-3.5" aria-hidden />
        Report a problem with this delivery
      </Button>
    );
  }

  return (
    <form action={formAction} className="grid gap-3 rounded-xl border border-amber-500/30 bg-amber-500/5 p-4">
      <input type="hidden" name="bookingId" value={bookingId} />
      <FieldShell id="field-dispute-reason" label="What went wrong?" error={errors.reason}>
        <textarea
          id="field-dispute-reason"
          name="reason"
          rows={3}
          required
          maxLength={500}
          defaultValue={state?.values?.reason ?? ""}
          placeholder="Explain why this delivery needs admin review (e.g. wrong recipient name, audio issue)..."
          aria-invalid={errors.reason ? true : undefined}
          aria-describedby={describedBy("field-dispute-reason", errors.reason)}
          className={`${inputClass} h-auto py-2.5`}
        />
      </FieldShell>
      {state?.error && <FormAlert tone="error">{state.error}</FormAlert>}
      {state?.message && <FormAlert tone="success">{state.message}</FormAlert>}
      <div className="flex flex-wrap justify-end gap-2">
        <Button type="button" variant="outline" onClick={() => setOpen(false)}>
          Close
        </Button>
        <Button type="submit" variant="outline" disabled={pending}>
          {pending ? "Submitting..." : "Submit dispute"}
        </Button>
      </div>
    </form>
  );
}

export function OrderHelpForm({ bookingId, refCode }: { bookingId: string; refCode: string }) {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState(submitOrderHelpAction, undefined);
  const errors = state?.fieldErrors ?? {};
  const values = state?.values ?? {};

  if (!open && !state?.message) {
    return (
      <Button type="button" variant="outline" onClick={() => setOpen(true)} className="gap-2 text-xs">
        <LifeBuoy className="size-3.5" aria-hidden />
        Need help with {refCode}?
      </Button>
    );
  }

  return (
    <form action={formAction} className="grid gap-3 rounded-xl border border-border bg-surface-2/60 p-4">
      <input type="hidden" name="bookingId" value={bookingId} />
      <Field
        label="Subject"
        name="subject"
        required
        defaultValue={values.subject ?? `Help with order ${refCode}`}
        error={errors.subject}
      />
      <FieldShell id="field-help-body" label="Message" error={errors.body}>
        <textarea
          id="field-help-body"
          name="body"
          rows={3}
          required
          maxLength={2000}
          defaultValue={values.body ?? ""}
          placeholder="Describe your question for HEYLO support..."
          aria-invalid={errors.body ? true : undefined}
          aria-describedby={describedBy("field-help-body", errors.body)}
          className={`${inputClass} h-auto py-2.5`}
        />
      </FieldShell>
      {state?.error && <FormAlert tone="error">{state.error}</FormAlert>}
      {state?.message && <FormAlert tone="success">{state.message}</FormAlert>}
      <div className="flex flex-wrap justify-end gap-2">
        <Button type="button" variant="outline" onClick={() => setOpen(false)}>
          Close
        </Button>
        <Button type="submit" disabled={pending}>
          {pending ? "Sending..." : "Send to support"}
        </Button>
      </div>
    </form>
  );
}
