"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";
import { buttonClass } from "@/components/ui/button";
import { formatPKR } from "@/lib/utils";
import { refreshBookingPaymentAction } from "../actions";
import type { BookingPaymentOutcome } from "../checkout";

const POLL_MS = 3000;
const GIVE_UP_AFTER = 20; // ~1 minute

/** Shown after Safepay sends the customer back. Polls until the order payment is confirmed. */
export function PaymentReturn({ bookingId, initial }: { bookingId: string; initial: BookingPaymentOutcome }) {
  const router = useRouter();
  const [outcome, setOutcome] = useState(initial);
  const [tries, setTries] = useState(0);
  const redirected = useRef(false);
  const orderUrl = `/account/orders/${bookingId}`;

  useEffect(() => {
    if (outcome.state !== "pending" || tries >= GIVE_UP_AFTER) return;
    const timer = window.setTimeout(async () => {
      const result = await refreshBookingPaymentAction(bookingId);
      setOutcome(result);
      setTries((n) => n + 1);
    }, POLL_MS);
    return () => window.clearTimeout(timer);
  }, [outcome.state, tries, bookingId]);

  useEffect(() => {
    if (outcome.state !== "paid" || redirected.current) return;
    redirected.current = true;
    const timer = window.setTimeout(() => router.replace(orderUrl), 1500);
    return () => window.clearTimeout(timer);
  }, [outcome.state, orderUrl, router]);

  if (outcome.state === "paid") {
    return (
      <Status icon={<CheckCircle2 className="size-10 text-emerald-500" aria-hidden />} title="Payment received">
        {outcome.totalPkr ? `We received ${formatPKR(outcome.totalPkr)}. ` : ""}Your brief is on its way to the creator.
        Taking you to your order…
      </Status>
    );
  }

  if (outcome.state === "failed" || outcome.state === "not_found") {
    return (
      <Status icon={<XCircle className="size-10 text-red-500" aria-hidden />} title="Payment didn't go through">
        No order was charged. If money left your account, it will be reversed by your bank.
        <span className="mt-4 flex justify-center gap-2">
          <Link href={orderUrl} className={buttonClass("primary")}>
            View order
          </Link>
          <Link href="/browse" className={buttonClass("outline")}>
            Browse creators
          </Link>
        </span>
      </Status>
    );
  }

  if (tries >= GIVE_UP_AFTER) {
    return (
      <Status icon={<Loader2 className="size-10 text-brand" aria-hidden />} title="Still confirming">
        Safepay hasn&apos;t confirmed this payment yet. Your order will update as soon as it does. You can safely leave
        this page.
        <span className="mt-4 flex justify-center gap-2">
          <Link href={orderUrl} className={buttonClass("primary")}>
            View order
          </Link>
        </span>
      </Status>
    );
  }

  return (
    <Status icon={<Loader2 className="size-10 animate-spin text-brand" aria-hidden />} title="Confirming your payment…">
      This usually takes a few seconds. Please don&apos;t close this page.
    </Status>
  );
}

function Status({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <div role="status" aria-live="polite" className="mx-auto flex max-w-md flex-col items-center rounded-2xl border border-border bg-surface p-8 text-center shadow-sm">
      {icon}
      <h1 className="mt-4 text-xl font-extrabold tracking-tight text-fg">{title}</h1>
      <p className="mt-2 text-sm leading-relaxed text-muted">{children}</p>
    </div>
  );
}
