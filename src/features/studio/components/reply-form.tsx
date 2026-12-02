"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { FormAlert, inputClass } from "@/components/ui/field";
import { replyToReview } from "../actions";

export function ReplyForm({ reviewId, existing }: { reviewId: string; existing: string | null }) {
  const [state, formAction, pending] = useActionState(replyToReview, undefined);
  const [open, setOpen] = useState(false);

  if (!open) {
    return (
      <Button variant="outline" onClick={() => setOpen(true)} className="h-8 w-fit px-3 text-xs">
        {existing ? "Edit reply" : "Reply"}
      </Button>
    );
  }
  return (
    <form action={formAction} className="grid gap-2">
      <input type="hidden" name="reviewId" value={reviewId} />
      <textarea name="reply" rows={3} maxLength={1000} defaultValue={existing ?? ""} aria-label="Your reply" className={`${inputClass} h-auto py-2`} />
      {state?.error && <FormAlert>{state.error}</FormAlert>}
      {state?.message && <FormAlert tone="success">{state.message}</FormAlert>}
      <div className="flex gap-2">
        <Button type="submit" disabled={pending} className="h-8 px-3 text-xs">
          {pending ? "Saving…" : "Post reply"}
        </Button>
        <Button variant="outline" onClick={() => setOpen(false)} className="h-8 px-3 text-xs">
          Close
        </Button>
      </div>
    </form>
  );
}
