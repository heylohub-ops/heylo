"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Info, Loader2, Lock, Plus } from "lucide-react";
import { buttonClass } from "@/components/ui/button";
import { inputClass } from "@/components/ui/field";
import { cn, formatPKR } from "@/lib/utils";
import { startTopupAction } from "../actions";
import { quoteTopup } from "../fees";
import type { WalletFees } from "../queries";

const PRESETS = [1000, 2500, 5000, 10000];

export function TopupForm({ fees, initialAmount, returnTo = "/account/wallet" }: { fees: WalletFees; initialAmount?: number; returnTo?: string }) {
  const router = useRouter();
  const [amount, setAmount] = useState(String(initialAmount ?? 2500));
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [pending, startTransition] = useTransition();

  const credit = Number.parseInt(amount, 10) || 0;
  const quote = quoteTopup(credit, fees.topupFeePct, fees.topupFeeFixedPkr);
  const tooSmall = credit > 0 && credit < fees.minTopupPkr;
  const tooBig = credit > fees.maxTopupPkr;

  function submit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setNotice("");
    if (!credit || tooSmall || tooBig) {
      setError(`Enter an amount between ${formatPKR(fees.minTopupPkr)} and ${formatPKR(fees.maxTopupPkr)}.`);
      return;
    }
    startTransition(async () => {
      const result = await startTopupAction(credit, returnTo);
      if (!result.ok) {
        if (result.needsAuth) {
          router.push(`/login?next=${encodeURIComponent(returnTo)}`);
          return;
        }
        setError(result.error);
        return;
      }
      if (result.credited) {
        setNotice(`${formatPKR(result.creditPkr)} added to your wallet.`);
        router.refresh();
        return;
      }
      window.location.assign(result.redirectUrl);
    });
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <div>
        <label htmlFor="topup-amount" className="text-sm font-semibold text-fg">
          Amount to add
        </label>
        <div className="mt-2 flex flex-wrap gap-2">
          {PRESETS.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => {
                setAmount(String(preset));
                setError("");
              }}
              className={cn(
                "rounded-full border px-3 py-1.5 text-xs font-semibold transition",
                credit === preset ? "border-brand bg-brand-soft/40 text-brand" : "border-border bg-surface text-fg hover:border-brand/50",
              )}
            >
              {formatPKR(preset)}
            </button>
          ))}
        </div>
        <div className="relative mt-3">
          <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm font-semibold text-muted">PKR</span>
          <input
            id="topup-amount"
            inputMode="numeric"
            pattern="[0-9]*"
            value={amount}
            onChange={(event) => {
              setAmount(event.target.value.replace(/[^0-9]/g, "").slice(0, 7));
              setError("");
            }}
            aria-invalid={error || tooSmall || tooBig ? true : undefined}
            aria-describedby="topup-hint"
            className={cn(inputClass, "pl-12 text-base font-semibold tabular-nums")}
          />
        </div>
        <p id="topup-hint" className={cn("mt-1.5 text-[11px]", tooSmall || tooBig ? "text-red-500" : "text-muted")}>
          Min {formatPKR(fees.minTopupPkr)} · max {formatPKR(fees.maxTopupPkr)}
        </p>
      </div>

      <dl className="space-y-1.5 rounded-xl border border-border bg-surface-2/50 p-3.5 text-xs">
        <div className="flex justify-between">
          <dt className="text-muted">Added to wallet</dt>
          <dd className="font-semibold tabular-nums text-fg">{formatPKR(quote.credit)}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-muted">Processing fee</dt>
          <dd className="font-semibold tabular-nums text-fg">{formatPKR(quote.fee)}</dd>
        </div>
        <div className="flex justify-between border-t border-border pt-1.5 text-sm">
          <dt className="font-bold text-fg">You pay</dt>
          <dd className="font-extrabold tabular-nums text-fg">{formatPKR(quote.charged)}</dd>
        </div>
      </dl>

      <button type="submit" disabled={pending} className={buttonClass("primary", "w-full")}>
        {pending ? (
          <>
            <Loader2 className="size-4 animate-spin" aria-hidden />
            Opening secure payment…
          </>
        ) : (
          <>
            <Plus className="size-4" aria-hidden />
            Add {formatPKR(quote.credit)}
          </>
        )}
      </button>

      {error && (
        <p role="alert" className="text-xs text-red-500">
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
          {notice}
        </p>
      )}

      {fees.testPayments ? (
        <p className="flex items-start gap-1.5 rounded-lg border border-amber-500/30 bg-amber-500/10 p-2.5 text-[11px] leading-relaxed text-amber-800 dark:text-amber-200">
          <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden />
          Test mode: no card is charged and the amount is added straight away.
        </p>
      ) : (
        <p className="flex items-start gap-1.5 text-[11px] leading-relaxed text-muted">
          <Lock className="mt-0.5 size-3 shrink-0 text-brand" aria-hidden />
          You&apos;ll pay on Safepay&apos;s secure page by card, Raast or mobile wallet. HEYLO never sees your card
          details. Wallet credit can be spent on HEYLO orders and isn&apos;t withdrawable.
        </p>
      )}
    </form>
  );
}
