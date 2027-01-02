"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Banknote, Check, Copy, CreditCard, ImagePlus, Loader2, Smartphone } from "lucide-react";
import { Button, focusRing } from "@/components/ui/button";
import { FieldShell, FormAlert, inputClass } from "@/components/ui/field";
import type { ManualPaymentAccounts } from "@/lib/pricing";
import { createBrowserSupabase } from "@/lib/supabase/client";
import { cn, formatPKR } from "@/lib/utils";
import { preparePaymentProofUpload, submitPaymentProofAction } from "../actions";

type PaymentMethodKey = "jazzcash" | "easypaisa" | "card";

const METHODS: { id: PaymentMethodKey; label: string; hint: string; icon: typeof Smartphone }[] = [
  { id: "jazzcash", label: "JazzCash", hint: "Mobile account transfer", icon: Smartphone },
  { id: "easypaisa", label: "Easypaisa", hint: "Mobile account transfer", icon: Smartphone },
  { id: "card", label: "Bank Card", hint: "Bank account / IBFT / Card deposit", icon: CreditCard },
];

export function OrderPaymentForm({
  bookingId,
  refCode,
  totalPkr,
  accounts,
  previousRejection,
}: {
  bookingId: string;
  refCode: string;
  totalPkr: number;
  accounts: ManualPaymentAccounts;
  previousRejection?: string | null;
}) {
  const router = useRouter();
  const [method, setMethod] = useState<PaymentMethodKey>("jazzcash");
  const [transactionId, setTransactionId] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [pending, startTransition] = useTransition();

  function copyValue(key: string, value: string) {
    if (!value) return;
    navigator.clipboard.writeText(value).then(() => {
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1500);
    });
  }

  function handleFileChange(nextFile: File | null) {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setFile(nextFile);
    setPreviewUrl(nextFile ? URL.createObjectURL(nextFile) : null);
    setError(null);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (transactionId.trim().length < 3) {
      setError("Please enter the Transaction ID shown on your payment receipt.");
      return;
    }
    if (!file) {
      setError("Please attach the payment screenshot showing your Transaction ID.");
      return;
    }

    startTransition(async () => {
      const prepared = await preparePaymentProofUpload(bookingId, file.type, file.size);
      if ("error" in prepared) {
        setError(prepared.error);
        return;
      }

      const supabase = createBrowserSupabase();
      const { error: uploadError } = await supabase.storage
        .from("payment-proofs")
        .uploadToSignedUrl(prepared.path, prepared.token, file);

      if (uploadError) {
        console.error("payment proof upload failed", uploadError);
        setError("Could not upload screenshot. Please try a JPG or PNG under 10 MB.");
        return;
      }

      const res = await submitPaymentProofAction({
        bookingId,
        method,
        transactionId: transactionId.trim(),
        proofPath: prepared.path,
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }

      setSubmitted(true);
      router.refresh();
    });
  }

  if (submitted) {
    return (
      <FormAlert tone="success">
        Payment screenshot submitted! We sent you an email and your payment is now under admin review.
      </FormAlert>
    );
  }

  const hasJazzCash = Boolean(accounts.jazzcashNumber || accounts.jazzcashTitle);
  const hasEasypaisa = Boolean(accounts.easypaisaNumber || accounts.easypaisaTitle);
  const hasBank = Boolean(accounts.bankAccountNumber || accounts.bankIban || accounts.bankAccountTitle);

  return (
    <form id="pay" onSubmit={handleSubmit} className="grid gap-5">
      {previousRejection && (
        <FormAlert tone="error">
          <strong>Previous submission rejected:</strong> {previousRejection}
        </FormAlert>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-brand/30 bg-brand-soft/30 px-4 py-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-muted">Amount to deposit ({refCode})</p>
          <p className="text-xl font-extrabold text-fg tabular-nums">{formatPKR(totalPkr)}</p>
        </div>
        <Banknote className="size-6 text-brand" aria-hidden />
      </div>

      <div>
        <p className="mb-2 text-sm font-semibold text-fg">1. Choose a payment method</p>
        <div className="grid gap-2 sm:grid-cols-3" role="radiogroup" aria-label="Payment method">
          {METHODS.map((opt) => {
            const Icon = opt.icon;
            const active = method === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setMethod(opt.id)}
                className={cn(
                  "flex items-start gap-2.5 rounded-xl border p-3 text-left transition",
                  active
                    ? "border-brand bg-brand-soft/40 ring-1 ring-brand/40"
                    : "border-border bg-surface-2/40 hover:border-brand/40",
                  focusRing,
                )}
              >
                <Icon className={cn("mt-0.5 size-4 shrink-0", active ? "text-brand" : "text-muted")} aria-hidden />
                <div>
                  <span className="block text-sm font-bold text-fg">{opt.label}</span>
                  <span className="block text-[11px] text-muted">{opt.hint}</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="rounded-xl border border-border bg-surface-2/50 p-4">
        <p className="text-xs font-bold uppercase tracking-wider text-muted">
          2. Deposit {formatPKR(totalPkr)} to this {METHODS.find((m) => m.id === method)?.label} account
        </p>

        {method === "jazzcash" &&
          (hasJazzCash ? (
            <AccountDetailsList
              rows={[
                { key: "jc-title", label: "Account title", value: accounts.jazzcashTitle },
                { key: "jc-num", label: "JazzCash number", value: accounts.jazzcashNumber, mono: true, copyable: true },
              ]}
              copiedKey={copiedKey}
              onCopy={copyValue}
            />
          ) : (
            <MissingAccountNotice method="JazzCash" />
          ))}

        {method === "easypaisa" &&
          (hasEasypaisa ? (
            <AccountDetailsList
              rows={[
                { key: "ep-title", label: "Account title", value: accounts.easypaisaTitle },
                { key: "ep-num", label: "Easypaisa number", value: accounts.easypaisaNumber, mono: true, copyable: true },
              ]}
              copiedKey={copiedKey}
              onCopy={copyValue}
            />
          ) : (
            <MissingAccountNotice method="Easypaisa" />
          ))}

        {method === "card" &&
          (hasBank ? (
            <AccountDetailsList
              rows={[
                { key: "bk-name", label: "Bank name", value: accounts.bankName },
                { key: "bk-title", label: "Account title", value: accounts.bankAccountTitle },
                { key: "bk-num", label: "Account number", value: accounts.bankAccountNumber, mono: true, copyable: true },
                { key: "bk-iban", label: "IBAN", value: accounts.bankIban, mono: true, copyable: true },
              ]}
              copiedKey={copiedKey}
              onCopy={copyValue}
            />
          ) : (
            <MissingAccountNotice method="Bank Card / Bank" />
          ))}

        {accounts.note && (
          <p className="mt-3 border-t border-border pt-2.5 text-xs leading-relaxed text-muted">{accounts.note}</p>
        )}
      </div>

      <div className="grid gap-4">
        <p className="text-sm font-semibold text-fg">3. Attach Transaction ID &amp; payment screenshot</p>

        <FieldShell
          id="field-tx-id"
          label="Transaction ID / Reference number"
          hint="Copy the exact TID / Reference ID from your JazzCash, Easypaisa, or bank receipt."
        >
          <input
            id="field-tx-id"
            name="transactionId"
            required
            maxLength={120}
            value={transactionId}
            onChange={(e) => setTransactionId(e.target.value)}
            placeholder="e.g. 019827364512"
            className={inputClass}
          />
        </FieldShell>

        <div>
          <label htmlFor="field-proof-file" className="mb-1.5 block text-sm font-medium text-fg">
            Payment screenshot
          </label>
          <label
            htmlFor="field-proof-file"
            className={cn(
              "flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-surface-2/40 p-5 text-center transition hover:border-brand/50",
              focusRing,
            )}
          >
            <ImagePlus className="size-6 text-brand" aria-hidden />
            <span className="text-sm font-medium text-fg">
              {file ? file.name : "Click to upload screenshot (JPG, PNG, or WebP)"}
            </span>
            <span className="text-xs text-muted">Make sure the Transaction ID and amount are clearly visible.</span>
            <input
              id="field-proof-file"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => handleFileChange(e.target.files?.[0] ?? null)}
              className="sr-only"
            />
          </label>

          {previewUrl && (
            <div className="mt-3 overflow-hidden rounded-xl border border-border bg-surface-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={previewUrl} alt="Selected payment screenshot preview" className="max-h-64 w-full object-contain" />
            </div>
          )}
        </div>
      </div>

      {error && <FormAlert tone="error">{error}</FormAlert>}

      <Button type="submit" disabled={pending} className="w-full sm:w-auto">
        {pending ? (
          <>
            <Loader2 className="size-4 animate-spin" aria-hidden />
            Uploading &amp; submitting…
          </>
        ) : (
          "Submit payment for review"
        )}
      </Button>
    </form>
  );
}

function AccountDetailsList({
  rows,
  copiedKey,
  onCopy,
}: {
  rows: { key: string; label: string; value: string; mono?: boolean; copyable?: boolean }[];
  copiedKey: string | null;
  onCopy: (key: string, value: string) => void;
}) {
  return (
    <dl className="mt-3 grid gap-2 text-sm">
      {rows
        .filter((r) => Boolean(r.value))
        .map((r) => (
          <div key={r.key} className="flex flex-wrap items-center justify-between gap-2">
            <dt className="text-xs text-muted">{r.label}</dt>
            <dd className="flex items-center gap-2 font-semibold text-fg">
              <span className={r.mono ? "font-mono text-xs sm:text-sm" : undefined}>{r.value}</span>
              {r.copyable && (
                <button
                  type="button"
                  onClick={() => onCopy(r.key, r.value)}
                  className="inline-flex items-center gap-1 rounded border border-border bg-surface px-2 py-0.5 text-[11px] font-medium text-muted hover:text-fg"
                >
                  {copiedKey === r.key ? <Check className="size-3 text-emerald-500" /> : <Copy className="size-3" />}
                  {copiedKey === r.key ? "Copied" : "Copy"}
                </button>
              )}
            </dd>
          </div>
        ))}
    </dl>
  );
}

function MissingAccountNotice({ method }: { method: string }) {
  return (
    <p className="mt-2 text-xs text-amber-700 dark:text-amber-300">
      {method} deposit details have not been configured by the admin yet. Please try another method or contact support.
    </p>
  );
}
