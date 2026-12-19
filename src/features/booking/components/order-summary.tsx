"use client";

import {
  BadgeCheck,
  ChevronDown,
  Clock,
  RefreshCw,
  ShieldCheck,
  Star,
  Tag,
} from "lucide-react";
import type { TalentService } from "@/data/talent-profile";
import { TalentPortrait } from "@/components/shared/talent-portrait";
import { isNewCreator } from "@/features/catalogue/rating";
import { cn, formatPKR, formatServicePrice } from "@/lib/utils";
import {
  formatISODate,
  occasionLabel,
  type AppliedPromo,
  type BookingDraft,
  type BookingTalent,
  type BookingTotals,
} from "../models";

export function OrderSummary({
  talent,
  service,
  draft,
  totals,
  appliedPromo,
  className,
}: {
  talent: BookingTalent;
  service: TalentService;
  draft: BookingDraft;
  totals: BookingTotals;
  appliedPromo: AppliedPromo | null;
  className?: string;
}) {
  return (
    <div className={cn("overflow-hidden rounded-2xl border border-border bg-surface shadow-xl shadow-brand/5", className)}>
      <div className="flex items-center gap-3 border-b border-border bg-surface-2/60 p-4">
        <div className="relative size-14 shrink-0 overflow-hidden rounded-2xl border border-border bg-surface-2">
          <TalentPortrait src={talent.avatarUrl} alt={talent.name} sizes="56px" />
        </div>
        <div className="min-w-0">
          <p className="flex items-center gap-1 truncate text-sm font-bold text-fg">
            {talent.name}
            {talent.verified && <BadgeCheck className="size-3.5 shrink-0 text-brand" aria-label="Verified" />}
          </p>
          <p className="truncate text-xs text-muted">{talent.categoryLabel}</p>
          <p className="mt-0.5 flex items-center gap-1 text-[11px] text-muted">
            {isNewCreator(talent) ? (
              <span className="inline-flex items-center rounded-full border border-brand/30 bg-brand-soft px-2 py-0.5 text-[10px] font-semibold text-brand">
                New
              </span>
            ) : (
              <>
                <Star className="size-3 fill-gold text-gold" aria-hidden />
                <span className="font-semibold text-fg">{talent.rating.toFixed(1)}</span>
                <span>({talent.reviewCount} reviews)</span>
              </>
            )}
          </p>
        </div>
      </div>

      <div className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-fg">{service.name}</p>
            <p className="mt-0.5 flex items-center gap-1 text-[11px] text-muted">
              <Clock className="size-3" aria-hidden />
              Delivered in {service.deliveryHours}h
            </p>
          </div>
          <p className="shrink-0 text-sm font-bold text-fg tabular-nums">{formatServicePrice(totals.subtotal)}</p>
        </div>

        <dl className="mt-4 space-y-2 border-t border-border pt-4 text-xs">
          {draft.occasion && <SummaryRow label="Occasion" value={occasionLabel(draft.occasion)} />}
          {draft.recipientName.trim() && <SummaryRow label="For" value={draft.recipientName.trim()} />}
          {draft.deliveryDate && <SummaryRow label="Deliver by" value={formatISODate(draft.deliveryDate)} />}
          {appliedPromo && <SummaryRow label="Promo" value={appliedPromo.code} accent />}
        </dl>

        <div className="mt-4 space-y-2 border-t border-border pt-4 text-sm">
          <PriceRow label="Video" value={formatServicePrice(totals.subtotal)} />
          {totals.fee > 0 && (
            <PriceRow
              label={`HEYLO service fee${service.isUrgent ? " (urgent)" : ""}`}
              value={formatPKR(totals.fee)}
              muted
            />
          )}
          {totals.discount > 0 && (
            <PriceRow label="Discount" value={`- ${formatPKR(totals.discount)}`} discount />
          )}
          {totals.safepayFee > 0 && (
            <PriceRow label="Safepay processing fee" value={formatPKR(totals.safepayFee)} muted />
          )}
          <div className="flex items-center justify-between border-t border-border pt-3">
            <p className="text-sm font-bold text-fg">Total</p>
            <p className="text-xl font-extrabold tracking-tight text-fg tabular-nums">
              {totals.total > 0 ? formatPKR(totals.total) : formatServicePrice(totals.total)}
            </p>
          </div>
          <p className="text-right text-[11px] text-muted">
            Includes Safepay&apos;s fee and tax. If the order is cancelled, Safepay&apos;s fee and tax are not returned.
          </p>
        </div>
      </div>

      <ul className="space-y-2.5 border-t border-border bg-surface-2/40 p-4">
        {[
          { icon: ShieldCheck, text: "Payment held securely until delivery" },
          { icon: RefreshCw, text: "One revision included, free" },
          { icon: Clock, text: "Clear delivery window, tracked by email" },
        ].map(({ icon: Icon, text }) => (
          <li key={text} className="flex items-center gap-2 text-[11px] text-muted">
            <Icon className="size-3.5 shrink-0 text-brand" aria-hidden />
            {text}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function MobileOrderSummary({
  talent,
  service,
  draft,
  totals,
  appliedPromo,
}: {
  talent: BookingTalent;
  service: TalentService;
  draft: BookingDraft;
  totals: BookingTotals;
  appliedPromo: AppliedPromo | null;
}) {
  return (
    <details className="group mb-5 rounded-2xl border border-border bg-surface lg:hidden">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-4 [&::-webkit-details-marker]:hidden">
        <span className="flex items-center gap-2 text-sm font-semibold text-fg">
          <Tag className="size-4 text-brand" aria-hidden />
          Order summary
          <span className="text-xs font-normal text-muted">for {talent.firstName}</span>
        </span>
        <span className="flex items-center gap-2">
          <span className="text-sm font-bold text-fg tabular-nums">{formatServicePrice(totals.total)}</span>
          <ChevronDown
            className="size-4 text-muted transition group-open:rotate-180"
            aria-hidden
          />
        </span>
      </summary>
      <div className="border-t border-border p-4 pt-3">
        <div className="flex items-center justify-between text-xs">
          <span className="text-muted">{service.name}</span>
          <span className="font-semibold text-fg">{formatServicePrice(totals.subtotal)}</span>
        </div>
        {totals.fee > 0 && (
          <div className="mt-1.5 flex items-center justify-between text-xs">
            <span className="text-muted">HEYLO service fee</span>
            <span className="font-semibold text-fg">{formatPKR(totals.fee)}</span>
          </div>
        )}
        {totals.safepayFee > 0 && (
          <div className="mt-1.5 flex items-center justify-between text-xs">
            <span className="text-muted">Safepay processing fee</span>
            <span className="font-semibold text-fg">{formatPKR(totals.safepayFee)}</span>
          </div>
        )}
        {totals.discount > 0 && (
          <div className="mt-1.5 flex items-center justify-between text-xs">
            <span className="text-muted">Discount ({appliedPromo?.code})</span>
            <span className="font-semibold text-emerald-600 dark:text-emerald-400">
              - {formatPKR(totals.discount)}
            </span>
          </div>
        )}
        <div className="mt-2 flex items-center justify-between border-t border-border pt-2 text-sm">
          <span className="font-bold text-fg">Total</span>
          <span className="font-extrabold text-fg">{formatServicePrice(totals.total)}</span>
        </div>
        <p className="mt-2 text-[11px] text-muted">
          {draft.occasion ? `${occasionLabel(draft.occasion)} · ` : ""}
          {draft.deliveryDate ? `Deliver by ${formatISODate(draft.deliveryDate)}` : `Delivered in ${service.deliveryHours}h`}
        </p>
      </div>
    </details>
  );
}

function SummaryRow({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="text-muted">{label}</dt>
      <dd className={cn("truncate font-semibold", accent ? "text-brand" : "text-fg")}>{value}</dd>
    </div>
  );
}

function PriceRow({
  label,
  value,
  muted,
  discount,
}: {
  label: string;
  value: string;
  muted?: boolean;
  discount?: boolean;
}) {
  return (
    <div className="flex items-center justify-between text-xs">
      <span className="text-muted">{label}</span>
      <span
        className={cn(
          "font-semibold tabular-nums",
          discount ? "text-emerald-600 dark:text-emerald-400" : muted ? "text-muted" : "text-fg",
        )}
      >
        {value}
      </span>
    </div>
  );
}

