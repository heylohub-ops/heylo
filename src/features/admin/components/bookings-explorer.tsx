"use client";

import { useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import { focusRing } from "@/components/ui/button";
import { inputClass } from "@/components/ui/field";
import { BookingStatusBadge } from "@/features/studio/components/booking-ui";
import { AdminBookingActions } from "@/features/admin/components/booking-actions";
import { Panel, formatDate } from "@/features/admin/components/admin-ui";
import type { AdminBooking, AdminBookingFilter } from "@/features/admin/queries";
import { cn, formatPKR } from "@/lib/utils";

const FILTERS: AdminBookingFilter[] = [
  "all",
  "paid",
  "active",
  "delivered",
  "completed",
  "declined",
  "overdue",
  "closed",
];

const FILTER_LABEL: Record<AdminBookingFilter, string> = {
  all: "All",
  paid: "New (Paid)",
  active: "In progress",
  delivered: "Delivered",
  completed: "Completed",
  declined: "Rejected",
  overdue: "Overdue",
  closed: "Closed / Disputed",
};

function matchesBookingFilter(b: AdminBooking, filter: AdminBookingFilter): boolean {
  if (filter === "all") return true;
  if (filter === "paid") return b.status === "paid";
  if (filter === "active") return b.status === "accepted" || b.status === "in_progress";
  if (filter === "delivered") return b.status === "delivered";
  if (filter === "completed") return b.status === "completed";
  if (filter === "declined") return b.status === "declined";
  if (filter === "overdue") return b.isOverdue;
  return b.status === "cancelled" || b.status === "expired" || b.status === "refunded" || b.status === "disputed";
}

function buildAdminBookingsUrl(filter: AdminBookingFilter, q: string) {
  const sp = new URLSearchParams();
  if (filter !== "all") sp.set("status", filter);
  if (q.trim()) sp.set("q", q.trim());
  const s = sp.toString();
  return s ? `/admin/bookings?${s}` : "/admin/bookings";
}

export function AdminBookingsExplorer({
  bookings,
  initialFilter,
  initialQ,
}: {
  bookings: AdminBooking[];
  initialFilter: AdminBookingFilter;
  initialQ: string;
}) {
  const [filter, setFilter] = useState<AdminBookingFilter>(initialFilter);
  const [q, setQ] = useState(initialQ);

  function changeFilter(next: AdminBookingFilter) {
    setFilter(next);
    window.history.replaceState(null, "", buildAdminBookingsUrl(next, q));
  }

  function changeQuery(next: string) {
    setQ(next);
    window.history.replaceState(null, "", buildAdminBookingsUrl(filter, next));
  }

  const { visible, counts } = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const searched = needle
      ? bookings.filter((b) =>
          [b.refCode, b.customerName, b.customerEmail, b.recipientName, b.talentName, b.serviceTitle]
            .filter(Boolean)
            .some((v) => String(v).toLowerCase().includes(needle)),
        )
      : bookings;

    const c = Object.fromEntries(FILTERS.map((f) => [f, 0])) as Record<AdminBookingFilter, number>;
    for (const b of searched) {
      for (const f of FILTERS) {
        if (matchesBookingFilter(b, f)) c[f] += 1;
      }
    }

    return {
      visible: searched.filter((b) => matchesBookingFilter(b, filter)),
      counts: c,
    };
  }, [bookings, q, filter]);

  return (
    <>
      <div className="mb-4 flex flex-col gap-2 sm:flex-row">
        <label htmlFor="bookings-q" className="sr-only">
          Search bookings
        </label>
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
          <input
            id="bookings-q"
            type="search"
            value={q}
            onChange={(e) => changeQuery(e.target.value)}
            placeholder="Search by ref (HL-...), customer, recipient or creator"
            className={cn(inputClass, "pl-9 pr-9")}
          />
          {q && (
            <button
              type="button"
              onClick={() => changeQuery("")}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-full text-muted hover:bg-surface-2 hover:text-fg"
            >
              <X className="size-4" aria-hidden />
            </button>
          )}
        </div>
      </div>

      <div className="mb-5 flex flex-wrap gap-2" role="tablist" aria-label="Filter bookings by status">
        {FILTERS.map((f) => {
          const active = f === filter;
          return (
            <button
              key={f}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => changeFilter(f)}
              className={cn(
                "rounded-full border px-3 py-1.5 text-xs font-medium transition sm:text-sm",
                active ? "border-brand bg-brand-soft font-semibold text-fg" : "border-border text-muted hover:text-fg",
                focusRing,
              )}
            >
              {FILTER_LABEL[f]} <span className="tabular-nums text-muted">{counts[f]}</span>
            </button>
          );
        })}
      </div>

      {visible.length === 0 ? (
        <Panel>
          <p className="text-sm text-muted">No bookings match this filter.</p>
        </Panel>
      ) : (
        <ul className="grid gap-4">
          {visible.map((b) => (
            <li key={b.id}>
              <Panel className="grid gap-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold text-fg">{b.refCode}</span>
                  <BookingStatusBadge status={b.status} />
                  {b.isOverdue && (
                    <span className="rounded-full border border-red-500/40 bg-red-500/10 px-2 py-0.5 text-xs font-semibold text-red-700 dark:text-red-300">
                      Overdue
                    </span>
                  )}
                  {b.isUrgent && (
                    <span className="rounded-full border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 text-xs font-semibold text-amber-700 dark:text-amber-300">
                      1hr Urgent
                    </span>
                  )}
                  <span className="ml-auto text-xs text-muted">Created {formatDate(b.createdAt)}</span>
                </div>

                <div className="grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
                  <div>
                    <p className="text-xs text-muted">Customer</p>
                    <p className="font-medium text-fg">{b.customerName ?? "Customer"}</p>
                    {b.customerEmail && <p className="truncate text-xs text-muted">{b.customerEmail}</p>}
                  </div>
                  <div>
                    <p className="text-xs text-muted">Creator</p>
                    <p className="font-medium text-fg">{b.talentName}</p>
                    <p className="text-xs text-muted">{b.serviceTitle}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted">Recipient & occasion</p>
                    <p className="font-medium text-fg">
                      {b.recipientName}
                      {b.fromName ? ` (from ${b.fromName})` : ""}
                    </p>
                    <p className="text-xs text-muted">{b.occasionLabel}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted">Amounts</p>
                    <p className="font-semibold text-fg tabular-nums">{formatPKR(b.totalPkr)} total</p>
                    <p className="text-xs text-muted tabular-nums">
                      Fee ({b.platformFeePct}%): {formatPKR(b.platformFeePkr)} · Creator: {formatPKR(b.talentEarningsPkr)}
                    </p>
                  </div>
                </div>

                <p className="whitespace-pre-wrap rounded-lg bg-surface-2 px-3.5 py-2.5 text-sm text-fg">
                  {b.instructions}
                </p>

                <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted">
                  {b.paidAt && <span>Paid: {formatDate(b.paidAt)}</span>}
                  {b.dueAt && <span>Deadline: {formatDate(b.dueAt)}</span>}
                  {b.deliveredAt && <span>Delivered: {formatDate(b.deliveredAt)}</span>}
                  {b.completedAt && <span>Completed: {formatDate(b.completedAt)}</span>}
                  {b.closedAt && <span>Closed: {formatDate(b.closedAt)}</span>}
                  {b.declineReason && <span>Decline reason: {b.declineReason}</span>}
                </div>

                {b.videoUrl && (
                  <details className="rounded-lg border border-border bg-surface-2/50 p-3">
                    <summary className="cursor-pointer text-xs font-semibold text-brand">Preview delivered video</summary>
                    <video src={b.videoUrl} controls preload="metadata" className="mt-3 aspect-video w-full max-w-md rounded-lg bg-black" />
                  </details>
                )}

                {b.events.length > 0 && (
                  <details className="rounded-lg border border-border bg-surface-2/40 p-3">
                    <summary className="cursor-pointer text-xs font-semibold text-muted hover:text-fg">
                      Booking history ({b.events.length} events)
                    </summary>
                    <ul className="mt-2.5 space-y-1.5 text-xs">
                      {b.events.map((ev) => (
                        <li key={ev.id} className="flex flex-wrap items-center gap-2 text-muted">
                          <span className="tabular-nums">{formatDate(ev.createdAt)}</span>
                          <span className="font-medium text-fg">
                            {ev.type === "status_changed"
                              ? `${ev.fromStatus ?? "?"} → ${ev.toStatus ?? "?"}`
                              : ev.type === "note"
                                ? `Note: ${ev.note ?? ""}`
                                : `Created (${ev.toStatus ?? ""})`}
                          </span>
                          {ev.isInternal && (
                            <span className="rounded bg-brand-soft px-1.5 py-0.5 text-[10px] font-semibold text-brand">
                              Internal
                            </span>
                          )}
                        </li>
                      ))}
                    </ul>
                  </details>
                )}

                <div className="border-t border-border pt-3">
                  <AdminBookingActions bookingId={b.id} status={b.status} />
                </div>
              </Panel>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
