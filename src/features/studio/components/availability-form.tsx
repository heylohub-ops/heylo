"use client";

import { useActionState } from "react";
import { FormAlert } from "@/components/ui/field";
import { cn } from "@/lib/utils";
import { setAvailability } from "../actions";

export function AvailabilityForm({ accepting }: { accepting: boolean }) {
  const [state, formAction, pending] = useActionState(setAvailability, undefined);

  return (
    <form action={formAction} className="grid gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-fg">
          {accepting ? (
            <>
              Status: <strong className="text-emerald-600 dark:text-emerald-400">Active</strong>. Fans can book you now.
            </>
          ) : (
            <>
              Status: <strong className="text-muted">Offline</strong>. Fans can&apos;t send new requests right now.
            </>
          )}
        </p>

        <div
          className="inline-flex rounded-lg border border-border bg-surface-2 p-1"
          role="group"
          aria-label="Availability status"
        >
          <button
            type="submit"
            name="accepting"
            value="true"
            disabled={pending || accepting}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand",
              accepting
                ? "bg-emerald-600 text-white shadow-sm"
                : "text-muted hover:text-fg disabled:opacity-50",
            )}
          >
            <span className={cn("size-2 rounded-full", accepting ? "bg-white" : "bg-emerald-500/70")} aria-hidden />
            Active
          </button>
          <button
            type="submit"
            name="accepting"
            value="false"
            disabled={pending || !accepting}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand",
              !accepting
                ? "bg-fg text-bg shadow-sm"
                : "text-muted hover:text-fg disabled:opacity-50",
            )}
          >
            <span className={cn("size-2 rounded-full", !accepting ? "bg-bg/80" : "bg-muted/60")} aria-hidden />
            Offline
          </button>
        </div>
      </div>

      {state?.error && <FormAlert>{state.error}</FormAlert>}
      {state?.message && <FormAlert tone="success">{state.message}</FormAlert>}
    </form>
  );
}
