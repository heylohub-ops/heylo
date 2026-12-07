"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { FormAlert, inputClass } from "@/components/ui/field";
import { updateCreatorControls } from "../actions";
import type { AdminTalent } from "../queries";

export function CreatorControlsForm({ talent }: { talent: AdminTalent }) {
  const [state, formAction, pending] = useActionState(updateCreatorControls, undefined);

  return (
    <form action={formAction} className="mt-3 rounded-xl border border-border bg-surface-2/50 p-3">
      <input type="hidden" name="talentId" value={talent.id} />
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-fg">
        <label className="inline-flex items-center gap-1.5">
          <input
            type="checkbox"
            name="isVerified"
            defaultChecked={talent.isVerified}
            className="size-4 accent-[var(--brand)]"
          />
          Verified badge
        </label>
        <label className="inline-flex items-center gap-1.5">
          <input
            type="checkbox"
            name="isFeatured"
            defaultChecked={talent.isFeatured}
            className="size-4 accent-[var(--brand)]"
          />
          Featured
        </label>
        <label className="inline-flex items-center gap-1.5">
          <input
            type="checkbox"
            name="acceptingRequests"
            defaultChecked={talent.acceptingRequests}
            className="size-4 accent-[var(--brand)]"
          />
          Active (accepting requests)
        </label>

        <label className="inline-flex items-center gap-2">
          <span className="text-muted">Commission % override:</span>
          <input
            type="number"
            name="feePctOverride"
            min={0}
            max={100}
            step="0.5"
            defaultValue={talent.feePctOverride ?? ""}
            placeholder="Default"
            className={`${inputClass} h-8 w-24 px-2 text-xs`}
          />
        </label>

        <Button type="submit" variant="outline" disabled={pending} className="ml-auto h-8 px-3 text-xs">
          {pending ? "Saving…" : "Save controls"}
        </Button>
      </div>

      {state?.error && <div className="mt-2"><FormAlert>{state.error}</FormAlert></div>}
      {state?.message && <div className="mt-2"><FormAlert tone="success">{state.message}</FormAlert></div>}
    </form>
  );
}
