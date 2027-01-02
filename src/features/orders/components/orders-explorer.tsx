"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { BadgeCheck, Film, Package, RefreshCw, Search, Sparkles, X } from "lucide-react";
import { EmptyState, Panel, formatDate } from "@/components/shared/dashboard-ui";
import { OrderTracker } from "@/components/shared/order-tracker";
import { buttonClass, focusRing } from "@/components/ui/button";
import { inputClass } from "@/components/ui/field";
import { BookingStatusBadge } from "@/features/studio/components/booking-ui";
import type { BookingStatus } from "@/features/studio/queries";
import { cn, formatPKR } from "@/lib/utils";
import type { OrderFilter, OrderScope, OrderSummary } from "../queries";

const FILTERS: OrderFilter[] = ["all", "requests", "payment", "active", "ready", "completed", "closed"];

const FILTER_LABEL: Record<OrderFilter, string> = {
  all: "All",
  requests: "Pending approval",
  payment: "Payment",
  active: "Recording",
  ready: "Ready to watch",
  completed: "Completed",
  closed: "Rejected / Closed",
};

function matchesFilter(status: BookingStatus, filter: OrderFilter): boolean {
  if (filter === "all") return true;
  if (filter === "requests") return status === "requested";
  if (filter === "payment") return status === "pending_payment" || status === "payment_under_review";
  if (filter === "active") return status === "paid" || status === "accepted" || status === "in_progress";
  if (filter === "ready") return status === "delivered";
  if (filter === "completed") return status === "completed";
  return status === "declined" || status === "expired" || status === "cancelled" || status === "refunded" || status === "disputed";
}

function buildOrdersUrl(filter: OrderFilter, q: string, scope: OrderScope) {
  const sp = new URLSearchParams();
  if (scope !== "placed") sp.set("scope", scope);
  if (filter !== "all") sp.set("status", filter);
  if (q.trim()) sp.set("q", q.trim());
  const s = sp.toString();
  return s ? `/account/orders?${s}` : "/account/orders";
}

export function OrdersExplorer({
  placedOrders,
  creatorOrders,
  isCreator,
  initialFilter,
  initialQ,
  initialScope,
}: {
  placedOrders: OrderSummary[];
  creatorOrders: OrderSummary[];
  isCreator: boolean;
  initialFilter: OrderFilter;
  initialQ: string;
  initialScope: OrderScope;
}) {
  const [filter, setFilter] = useState<OrderFilter>(initialFilter);
  const [q, setQ] = useState(initialQ);
  const [scope, setScope] = useState<OrderScope>(initialScope === "creator" && isCreator ? "creator" : "placed");

  function syncUrl(nextFilter: OrderFilter, nextQ: string, nextScope: OrderScope) {
    window.history.replaceState(null, "", buildOrdersUrl(nextFilter, nextQ, nextScope));
  }

  function changeFilter(next: OrderFilter) {
    setFilter(next);
    syncUrl(next, q, scope);
  }

  function changeQuery(next: string) {
    setQ(next);
    syncUrl(filter, next, scope);
  }

  function changeScope(next: OrderScope) {
    setScope(next);
    syncUrl(filter, q, next);
  }

  const all = scope === "creator" ? creatorOrders : placedOrders;

  const { visible, counts } = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const searched = needle
      ? all.filter((o) =>
          [o.refCode, o.talentName, o.recipientName, o.fromName, o.serviceTitle, o.occasionLabel, o.customerName]
            .filter(Boolean)
            .some((v) => String(v).toLowerCase().includes(needle)),
        )
      : all;

    const c: Record<OrderFilter, number> = { all: 0, requests: 0, payment: 0, active: 0, ready: 0, completed: 0, closed: 0 };
    for (const item of searched) {
      for (const f of FILTERS) {
        if (matchesFilter(item.status, f)) c[f] += 1;
      }
    }

    return {
      visible: searched.filter((o) => matchesFilter(o.status, filter)),
      counts: c,
    };
  }, [all, q, filter]);

  return (
    <>
      {isCreator && (
        <div className="mb-5 inline-flex rounded-xl border border-border bg-surface p-1">
          <button
            type="button"
            onClick={() => changeScope("placed")}
            className={cn(
              "rounded-lg px-3 py-1.5 text-xs font-semibold transition sm:text-sm",
              scope === "placed" ? "bg-brand text-white" : "text-muted hover:text-fg",
              focusRing,
            )}
          >
            Booked by me
          </button>
          <button
            type="button"
            onClick={() => changeScope("creator")}
            className={cn(
              "rounded-lg px-3 py-1.5 text-xs font-semibold transition sm:text-sm",
              scope === "creator" ? "bg-brand text-white" : "text-muted hover:text-fg",
              focusRing,
            )}
          >
            Ordered from me (Creator)
          </button>
        </div>
      )}

      <div className="mb-4 flex flex-col gap-2 sm:flex-row">
        <label htmlFor="orders-q" className="sr-only">
          Search orders
        </label>
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
          <input
            id="orders-q"
            type="search"
            value={q}
            onChange={(e) => changeQuery(e.target.value)}
            placeholder="Search by ref (HL-...), creator or recipient name"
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

      <div className="mb-6 flex flex-wrap gap-2" role="tablist" aria-label="Filter orders by status">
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
          <EmptyState title={q ? "No matching orders" : "No orders yet"}>
            {q
              ? "Try clearing your search or checking another status tab."
              : scope === "creator"
                ? "You have no fan orders in this tab yet. Open Studio Requests to respond to incoming bookings."
                : "Once you book a personalised video from a HEYLO star, every request and delivery will show up here."}
            {!q && (
              <div className="mt-4">
                <Link href={scope === "creator" ? "/studio/requests" : "/browse"} className={buttonClass("primary")}>
                  {scope === "creator" ? "Open Studio Requests" : "Explore stars"}
                </Link>
              </div>
            )}
          </EmptyState>
        </Panel>
      ) : (
        <ul className="grid gap-4">
          {visible.map((order) => (
            <li key={order.id}>
              <OrderCard order={order} scope={scope} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function statusSubtitle(order: OrderSummary): string {
  if (order.status === "completed") return `Completed ${formatDate(order.completedAt ?? order.deliveredAt ?? order.createdAt)}`;
  if (order.status === "delivered") return `Delivered ${formatDate(order.deliveredAt ?? order.createdAt)}`;
  if (order.status === "payment_under_review") return `Payment proof submitted · Under admin review`;
  if (order.status === "pending_payment") return `Approved — awaiting your payment screenshot`;
  if (order.status === "requested") return `Requested ${formatDate(order.createdAt)} · waiting for creator`;
  if (order.status === "declined") return `Rejected ${formatDate(order.closedAt ?? order.createdAt)}`;
  if (order.status === "cancelled" || order.status === "expired" || order.status === "refunded") {
    return `Closed ${formatDate(order.closedAt ?? order.createdAt)}`;
  }
  return `Paid ${formatDate(order.paidAt ?? order.createdAt)}`;
}

function OrderCard({ order, scope }: { order: OrderSummary; scope: OrderScope }) {
  const watchable = order.hasVideo || order.status === "delivered" || order.status === "completed";
  const rebookable =
    scope === "placed" &&
    Boolean(order.talentSlug) &&
    (order.status === "declined" || order.status === "expired" || order.status === "cancelled" || order.status === "refunded");

  return (
    <Panel className="p-4 sm:p-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-start gap-3.5">
          <div className="relative size-14 shrink-0 overflow-hidden rounded-full border border-border bg-surface-2">
            {order.talentAvatarUrl ? (
              <Image src={order.talentAvatarUrl} alt={order.talentName} fill sizes="56px" className="object-cover" />
            ) : (
              <span className="grid size-full place-items-center text-base font-bold text-muted">
                {order.talentName.slice(0, 1).toUpperCase()}
              </span>
            )}
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="flex items-center gap-1 text-base font-bold text-fg">
                {scope === "creator" ? (order.customerName ?? `Order for ${order.recipientName}`) : order.talentName}
                {scope === "placed" && order.talentVerified && <BadgeCheck className="size-4 shrink-0 text-brand" aria-label="Verified" />}
              </h2>
              <span className="rounded bg-surface-2 px-1.5 py-0.5 font-mono text-[11px] text-muted">{order.refCode}</span>
              <BookingStatusBadge status={order.status} />
              {order.isUrgent && (
                <span className="rounded-full border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 text-[11px] font-semibold text-amber-600 dark:text-amber-300">
                  Urgent
                </span>
              )}
            </div>

            <p className="mt-1 text-sm text-fg/85">
              ↳ {order.occasionLabel} for <span className="font-semibold">{order.recipientName}</span>
              {order.fromName ? <span className="text-muted"> · from {order.fromName}</span> : null}
            </p>

            <div className="mt-2 flex flex-wrap items-center gap-2.5 text-xs text-muted">
              <span>{statusSubtitle(order)}</span>
              <span>·</span>
              <span className="font-semibold tabular-nums text-fg">
                {formatPKR(scope === "creator" ? order.earningsPkr : order.totalPkr)}
              </span>
              {order.hasReview && (
                <>
                  <span>·</span>
                  <span className="inline-flex items-center gap-1 text-amber-500">
                    <Sparkles className="size-3" aria-hidden /> Reviewed
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
          {watchable ? (
            <Link href={`/account/orders/${order.id}`} className={buttonClass("primary", "gap-2")}>
              <Film className="size-4" aria-hidden />
              View
            </Link>
          ) : scope === "placed" && order.status === "pending_payment" ? (
            <Link href={`/account/orders/${order.id}#pay`} className={buttonClass("primary", "gap-2")}>
              <Package className="size-4" aria-hidden />
              Pay now
            </Link>
          ) : (
            <Link href={`/account/orders/${order.id}`} className={buttonClass("outline", "gap-2")}>
              <Package className="size-4" aria-hidden />
              View details
            </Link>
          )}

          {rebookable && (
            <Link href={`/book/${order.talentSlug}`} className={buttonClass("outline", "gap-2")}>
              <RefreshCw className="size-4" aria-hidden />
              Rebook
            </Link>
          )}

          {scope === "creator" && (
            <Link href="/studio/requests" className={buttonClass("outline", "text-xs")}>
              Studio →
            </Link>
          )}
        </div>
      </div>
      <OrderTracker
        className="mt-4"
        variant="compact"
        order={order}
        creatorName={order.talentName}
        audience={scope === "creator" ? "creator" : "fan"}
      />
    </Panel>
  );
}
