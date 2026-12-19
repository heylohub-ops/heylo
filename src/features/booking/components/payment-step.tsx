"use client";

import { Check, Info, Loader2, Lock, Pencil, ShieldCheck, Tag, X } from "lucide-react";
import Link from "next/link";
import { buttonClass } from "@/components/ui/button";
import { inputClass } from "@/components/ui/field";
import type { BookingFees } from "../queries";
import { cn, formatPKR } from "@/lib/utils";
import {
  formatISODate,
  type AppliedPromo,
  type BookingDraft,
  type BookingTotals,
} from "../models";

export function PaymentStep({
  draft,
  update,
  errors,
  totals,
  appliedPromo,
  promoInput,
  onPromoInput,
  onApplyPromo,
  onRemovePromo,
  promoError,
  checkingPromo,
  fees,
  paymentCancelled,
  onEditDelivery,
  firstName,
}: {
  draft: BookingDraft;
  update: (patch: Partial<BookingDraft>) => void;
  errors: Record<string, string>;
  totals: BookingTotals;
  appliedPromo: AppliedPromo | null;
  promoInput: string;
  onPromoInput: (value: string) => void;
  onApplyPromo: () => void;
  onRemovePromo: () => void;
  promoError: string;
  checkingPromo: boolean;
  fees: BookingFees;
  paymentCancelled: boolean;
  onEditDelivery: () => void;
  firstName: string;
}) {
  return (
    <div className="space-y-7">
      <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface-2/50 p-3.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <Check className="size-4 shrink-0 text-brand" aria-hidden />
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">Needed by</p>
            <p className="truncate text-xs font-semibold text-fg">
              {formatISODate(draft.deliveryDate) || "Pick a date"} · updates in your HEYLO orders
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onEditDelivery}
          className="inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold text-brand transition hover:bg-brand-soft/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
        >
          <Pencil className="size-3" aria-hidden />
          Edit
        </button>
      </div>

      <section aria-labelledby="pay-with-safepay">
        <p id="pay-with-safepay" className="text-sm font-bold text-fg">
          Pay securely with Safepay
        </p>
        <div className="mt-3 rounded-xl border border-brand/30 bg-brand-soft/20 p-4">
          <div className="flex items-center gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-brand text-white dark:text-slate-950">
              <Lock className="size-5" aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">Paying now</p>
              <p className="text-lg font-extrabold tabular-nums text-fg">{formatPKR(totals.total)}</p>
            </div>
          </div>
          <dl className="mt-3 space-y-1 border-t border-border pt-3 text-[11px]">
            <div className="flex justify-between">
              <dt className="text-muted">Video</dt>
              <dd className="font-semibold tabular-nums text-fg">{formatPKR(totals.subtotal)}</dd>
            </div>
            {totals.discount > 0 && (
              <div className="flex justify-between">
                <dt className="text-muted">Promo discount</dt>
                <dd className="font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
                  − {formatPKR(totals.discount)}
                </dd>
              </div>
            )}
            {totals.fee > 0 && (
              <div className="flex justify-between">
                <dt className="text-muted">HEYLO service fee</dt>
                <dd className="font-semibold tabular-nums text-fg">{formatPKR(totals.fee)}</dd>
              </div>
            )}
            {totals.safepayFee > 0 && (
              <div className="flex justify-between">
                <dt className="text-muted">Safepay fee and tax</dt>
                <dd className="font-semibold tabular-nums text-fg">{formatPKR(totals.safepayFee)}</dd>
              </div>
            )}
            <div className="flex justify-between border-t border-border pt-2 font-bold">
              <dt className="text-fg">Total charged on Safepay</dt>
              <dd className="tabular-nums text-fg">{formatPKR(totals.total)}</dd>
            </div>
          </dl>
        </div>

        {paymentCancelled && (
          <p role="status" className="mt-2 text-xs text-amber-700 dark:text-amber-300">
            Payment cancelled. Nothing was charged. You can try again whenever you&apos;re ready.
          </p>
        )}

        <p className="mt-2.5 flex items-start gap-1.5 text-[11px] leading-relaxed text-muted">
          <Lock className="mt-0.5 size-3 shrink-0 text-brand" aria-hidden />
          Safepay&apos;s secure page accepts cards, Raast and mobile wallets. HEYLO never sees your card details. The
          Safepay fee and tax are not returned if you cancel. We return HEYLO&apos;s service fee as part of your refund.
        </p>
      </section>

      <div>
        <p className="text-sm font-bold text-fg">Promo code</p>
        {appliedPromo ? (
          <div className="mt-2 flex items-center justify-between gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3">
            <div className="flex min-w-0 items-center gap-2">
              <Tag className="size-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden />
              <div className="min-w-0">
                <p className="text-xs font-bold text-emerald-700 dark:text-emerald-300">{appliedPromo.code}</p>
                <p className="truncate text-[10px] text-emerald-700/80 dark:text-emerald-300/80">
                  {appliedPromo.label}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onRemovePromo}
              className="inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold text-emerald-700 transition hover:bg-emerald-500/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 dark:text-emerald-300"
            >
              <X className="size-3" aria-hidden />
              Remove
            </button>
          </div>
        ) : (
          <div className="mt-2 flex gap-2">
            <label htmlFor="promo-code" className="sr-only">
              Promo code
            </label>
            <input
              id="promo-code"
              name="promoCode"
              value={promoInput}
              onChange={(event) => onPromoInput(event.target.value.toUpperCase())}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  onApplyPromo();
                }
              }}
              placeholder="Enter a code"
              maxLength={24}
              aria-invalid={promoError ? true : undefined}
              aria-describedby={promoError ? "promo-error" : undefined}
              className={cn(inputClass, "flex-1 uppercase placeholder:normal-case")}
            />
            <button
              type="button"
              onClick={onApplyPromo}
              disabled={checkingPromo}
              className={buttonClass("outline", "shrink-0")}
            >
              {checkingPromo ? <Loader2 className="size-4 animate-spin" aria-hidden /> : "Apply"}
            </button>
          </div>
        )}
        {promoError && (
          <p id="promo-error" role="alert" className="mt-1.5 text-xs text-red-500">
            {promoError}
          </p>
        )}
        {!appliedPromo && !promoError && (
          <p className="mt-1.5 text-[11px] text-muted">
            Have a code from {firstName}? Add it here.
          </p>
        )}
      </div>

      <div className="rounded-xl border border-border bg-surface-2/50 p-4">
        <p className="flex items-center gap-1.5 text-xs font-semibold text-fg">
          <ShieldCheck className="size-4 text-brand" aria-hidden />
          What happens after you pay
        </p>
        <ol className="mt-2.5 space-y-1.5 text-[11px] leading-relaxed text-muted">
          <li>1. Your brief goes straight to {firstName}. They accept within a few hours.</li>
          <li>2. They record your video and send it by the date you chose.</li>
          <li>3. You get a private link, plus one free revision if anything needs tweaking.</li>
        </ol>
      </div>

      <div>
        <div className="flex items-start gap-3">
          <input
            id="field-acceptTerms"
            type="checkbox"
            name="acceptTerms"
            checked={draft.acceptTerms}
            onChange={(event) => update({ acceptTerms: event.target.checked })}
            aria-invalid={errors.acceptTerms ? true : undefined}
            aria-describedby={errors.acceptTerms ? "acceptTerms-error" : undefined}
            className="mt-0.5 size-4 shrink-0 accent-[var(--brand)]"
          />
          <p className="text-[11px] leading-relaxed text-muted">
            <label htmlFor="field-acceptTerms" className="cursor-pointer">
              I agree to the{" "}
            </label>
            <Link href="/terms" className="font-semibold text-brand underline underline-offset-2 hover:text-brand-strong">
              terms of service
            </Link>{" "}
            and the{" "}
            <Link href="/refunds" className="font-semibold text-brand underline underline-offset-2 hover:text-brand-strong">
              refund policy
            </Link>
            , and I&apos;m happy for HEYLO to email me about this order.
          </p>
        </div>
        {errors.acceptTerms && (
          <p id="acceptTerms-error" role="alert" className="mt-1.5 text-xs text-red-500">
            {errors.acceptTerms}
          </p>
        )}
      </div>

      {fees.testPayments && (
        <div className="flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5">
          <Info className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden />
          <p className="text-[11px] leading-relaxed text-amber-800 dark:text-amber-200">
            <span className="font-semibold">Test payments are on.</span> The order is confirmed at once and no card is
            charged.
          </p>
        </div>
      )}

      <p className="text-center text-[11px] text-muted">
        <span className="font-semibold text-fg">{formatPKR(totals.total)}</span> will be charged on Safepay
        {totals.fee > 0 ? `, including a ${formatPKR(totals.fee)} HEYLO service fee` : ""}
        {totals.safepayFee > 0 ? ` and ${formatPKR(totals.safepayFee)} Safepay fee and tax` : ""}.
      </p>
    </div>
  );
}
