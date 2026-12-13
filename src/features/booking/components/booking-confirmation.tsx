"use client";

import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock,
  Mail,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Star,
} from "lucide-react";
import { buttonClass } from "@/components/ui/button";
import { TalentPortrait } from "@/components/shared/talent-portrait";
import { formatPKR } from "@/lib/utils";
import { formatISODate, type BookingOrder, type BookingTalent } from "../models";

export function BookingConfirmation({
  order,
  talent,
}: {
  order: BookingOrder;
  talent: BookingTalent;
}) {
  const awaitingPayment = order.status === "pending_payment";
  return (
    <div className="mx-auto max-w-2xl">
      <div className="rounded-3xl border border-border bg-surface p-6 text-center shadow-xl shadow-brand/5 sm:p-8">
        <span className="mx-auto grid size-16 place-items-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
          <CheckCircle2 className="size-9" aria-hidden />
        </span>
        <p className="mt-4 text-[11px] font-semibold uppercase tracking-[0.16em] text-brand">
          {awaitingPayment ? "Order placed" : "Request sent"}
        </p>
        <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-fg sm:text-3xl">
          {awaitingPayment ? "Almost there." : `${talent.firstName} has your brief.`}
        </h2>
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">
          {awaitingPayment
            ? `Your order is waiting for payment confirmation. Once it's confirmed, ${talent.firstName} gets your brief.`
            : `${talent.firstName} will accept or decline soon. Track every step, and watch your video when it's ready, from your orders.`}
        </p>

        <div className="mt-6 rounded-2xl border border-border bg-surface-2/50 p-4 text-left">
          <div className="flex items-center gap-3">
            <div className="relative size-12 shrink-0 overflow-hidden rounded-xl border border-border bg-surface">
              <TalentPortrait src={talent.avatarUrl} alt={talent.name} sizes="48px" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-1 truncate text-sm font-bold text-fg">
                {talent.name}
                {talent.verified && <BadgeCheck className="size-3.5 shrink-0 text-brand" aria-label="Verified" />}
              </p>
              <p className="truncate text-xs text-muted">
                {order.serviceName} · for {order.recipientName}
              </p>
            </div>
            <p className="shrink-0 text-sm font-extrabold text-fg tabular-nums">{formatPKR(order.total)}</p>
          </div>

          <dl className="mt-4 grid gap-2 border-t border-border pt-4 text-xs sm:grid-cols-2">
            <div className="flex items-center gap-1.5">
              <CalendarDays className="size-3.5 text-brand" aria-hidden />
              <dt className="text-muted">Deliver by</dt>
              <dd className="ml-auto font-semibold text-fg">{formatISODate(order.deliveryDate)}</dd>
            </div>
            <div className="flex items-center gap-1.5">
              <Sparkles className="size-3.5 text-brand" aria-hidden />
              <dt className="text-muted">Occasion</dt>
              <dd className="ml-auto font-semibold text-fg">{order.occasion}</dd>
            </div>
          </dl>

          <p className="mt-4 flex items-center justify-between gap-2 rounded-lg bg-surface px-3 py-2 text-[11px]">
            <span className="text-muted">Order reference</span>
            <span className="font-bold tracking-wide text-fg">{order.code}</span>
          </p>
        </div>

        <ol className="mt-6 grid gap-3 text-left sm:grid-cols-3">
          <TimelineStep
            icon={Check}
            title={awaitingPayment ? "Order placed" : "Brief sent"}
            body="Done just now"
            active
          />
          <TimelineStep icon={Clock} title="Recording" body={`${talent.firstName} gets to work`} />
          <TimelineStep icon={Mail} title="Delivered" body={`By ${formatISODate(order.deliveryDate)}`} />
        </ol>

        <div className="mt-6 grid gap-2 sm:grid-cols-2">
          <Link href={`/account/orders/${order.id}`} className={buttonClass("primary", "w-full")}>
            Track your order
            <ArrowRight className="size-4" aria-hidden />
          </Link>
          <Link href="/account/orders" className={buttonClass("outline", "w-full")}>
            All my orders
          </Link>
        </div>
        <Link
          href={`/t/${talent.slug}`}
          className="mt-3 inline-block text-xs font-semibold text-brand underline-offset-2 hover:underline"
        >
          Back to {talent.firstName}&apos;s profile
        </Link>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        {[
          { icon: ShieldCheck, title: "Payment protected", body: "Funds release only after delivery." },
          { icon: RefreshCw, title: "One free revision", body: "Ask for a tweak if it's not right." },
          { icon: Star, title: "Real support", body: "Our team is here if anything goes wrong." },
        ].map(({ icon: Icon, title, body }) => (
          <div key={title} className="rounded-2xl border border-border bg-surface p-4">
            <Icon className="size-4 text-brand" aria-hidden />
            <p className="mt-2 text-xs font-bold text-fg">{title}</p>
            <p className="mt-0.5 text-[11px] leading-relaxed text-muted">{body}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function TimelineStep({
  icon: Icon,
  title,
  body,
  active,
}: {
  icon: typeof Check;
  title: string;
  body: string;
  active?: boolean;
}) {
  return (
    <li className="flex items-start gap-2.5 rounded-xl border border-border bg-surface-2/40 p-3">
      <span
        className={
          active
            ? "grid size-7 shrink-0 place-items-center rounded-full bg-brand text-white dark:text-slate-950"
            : "grid size-7 shrink-0 place-items-center rounded-full bg-surface text-muted"
        }
      >
        <Icon className="size-3.5" aria-hidden />
      </span>
      <span>
        <span className="block text-xs font-bold text-fg">{title}</span>
        <span className="mt-0.5 block text-[10px] text-muted">{body}</span>
      </span>
    </li>
  );
}
