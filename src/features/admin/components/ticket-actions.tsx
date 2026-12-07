"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { FormAlert, inputClass } from "@/components/ui/field";
import { updateSupportTicket } from "../actions";
import type { AdminTicket } from "../queries";

export function AdminTicketActions({ ticket }: { ticket: AdminTicket }) {
  const [state, formAction, pending] = useActionState(updateSupportTicket, undefined);

  return (
    <form action={formAction} className="mt-3 flex flex-wrap items-center gap-2 border-t border-border pt-3">
      <input type="hidden" name="ticketId" value={ticket.id} />

      <label className="inline-flex items-center gap-1.5 text-xs text-muted">
        Status
        <select name="status" defaultValue={ticket.status} className={`${inputClass} h-8 w-32 px-2 text-xs`}>
          <option value="open">Open</option>
          <option value="pending">Pending</option>
          <option value="resolved">Resolved</option>
          <option value="closed">Closed</option>
        </select>
      </label>

      <label className="inline-flex items-center gap-1.5 text-xs text-muted">
        Priority
        <select name="priority" defaultValue={ticket.priority} className={`${inputClass} h-8 w-28 px-2 text-xs`}>
          <option value="low">Low</option>
          <option value="normal">Normal</option>
          <option value="high">High</option>
          <option value="urgent">Urgent</option>
        </select>
      </label>

      <Button type="submit" variant="outline" disabled={pending} className="h-8 px-3 text-xs">
        {pending ? "Saving…" : "Update"}
      </Button>

      {state?.error && <div className="w-full"><FormAlert>{state.error}</FormAlert></div>}
      {state?.message && <div className="w-full"><FormAlert tone="success">{state.message}</FormAlert></div>}
    </form>
  );
}
