"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { FormAlert, inputClass } from "@/components/ui/field";
import { processPayout } from "../actions";
import type { AdminPayoutItem } from "../queries";

export function AdminPayoutActions({
  payoutId,
  status,
}: {
  payoutId: string;
  status: AdminPayoutItem["status"];
}) {
  const [state, formAction, pending] = useActionState(processPayout, undefined);

  if (status !== "pending" && status !== "processing") return null;

  return (
    <form action={formAction} className="mt-3 grid gap-2.5 border-t border-border pt-3">
      <input type="hidden" name="payoutId" value={payoutId} />
      <div className="grid gap-2 sm:grid-cols-2">
        <input
          type="text"
          name="reference"
          maxLength={120}
          placeholder="Bank / wallet transaction reference"
          className={inputClass}
        />
        <input
          type="text"
          name="notes"
          maxLength={500}
          placeholder="Optional admin notes"
          className={inputClass}
        />
      </div>

      <div className="flex flex-wrap gap-2">
        {status === "pending" && (
          <Button type="submit" name="action" value="processing" variant="outline" disabled={pending} className="h-8 px-3 text-xs">
            Mark processing
          </Button>
        )}
        <Button type="submit" name="action" value="paid" disabled={pending} className="h-8 px-3 text-xs">
          Approve & mark paid
        </Button>
        <Button
          type="submit"
          name="action"
          value="failed"
          variant="outline"
          disabled={pending}
          className="h-8 border-red-500/40 px-3 text-xs text-red-600 hover:bg-red-500/10 dark:text-red-400"
        >
          Mark failed
        </Button>
        <Button
          type="submit"
          name="action"
          value="cancelled"
          variant="outline"
          disabled={pending}
          className="h-8 px-3 text-xs"
        >
          Cancel
        </Button>
      </div>

      {state?.error && <FormAlert>{state.error}</FormAlert>}
      {state?.message && <FormAlert tone="success">{state.message}</FormAlert>}
    </form>
  );
}
