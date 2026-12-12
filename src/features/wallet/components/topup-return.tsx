"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";
import { buttonClass } from "@/components/ui/button";
import { formatPKR } from "@/lib/utils";
import { refreshTopupAction } from "../actions";
import type { TopupOutcome } from "../confirm";

const POLL_MS = 3000;
const GIVE_UP_AFTER = 20; // ~1 minute

/** Shown after Safepay sends the customer back. Polls until the payment is confirmed. */
export function TopupReturn({ topupId, next, initial }: { topupId: string; next: string; initial: TopupOutcome }) {
  const router = useRouter();
  const [outcome, setOutcome] = useState(initial);
  const [tries, setTries] = useState(0);
  const redirected = useRef(false);

  useEffect(() => {
    if (outcome.state !== "pending" || tries >= GIVE_UP_AFTER) return;
    const timer = window.setTimeout(async () => {
      const result = await refreshTopupAction(topupId);
      setOutcome(result);
      setTries((n) => n + 1);
    }, POLL_MS);
    return () => window.clearTimeout(timer);
  }, [outcome.state, tries, topupId]);

  useEffect(() => {
    if (outcome.state !== "succeeded" || redirected.current) return;
    redirected.current = true;
    const timer = window.setTimeout(() => router.replace(next), 1500);
    return () => window.clearTimeout(timer);
  }, [outcome.state, next, router]);

  if (outcome.state === "succeeded") {
    return (
      <Status icon={<CheckCircle2 className="size-10 text-emerald-500" aria-hidden />} title="Payment received">
        {outcome.creditPkr ? `${formatPKR(outcome.creditPkr)} is now in your wallet. ` : ""}Taking you back…
      </Status>
    );
  }

  if (outcome.state === "failed" || outcome.state === "not_found") {
    return (
      <Status icon={<XCircle className="size-10 text-red-500" aria-hidden />} title="Payment didn't go through">
        Nothing was added to your wallet. If money left your account, it will be reversed by your bank.
        <span className="mt-4 flex justify-center gap-2">
          <Link href={next} className={buttonClass("primary")}>
            Try again
          </Link>
          <Link href="/account/wallet" className={buttonClass("outline")}>
            My wallet
          </Link>
        </span>
      </Status>
    );
  }

  if (tries >= GIVE_UP_AFTER) {
    return (
      <Status icon={<Loader2 className="size-10 text-brand" aria-hidden />} title="Still confirming">
        Safepay hasn&apos;t confirmed this payment yet. It will appear in your wallet as soon as it does. You can
        safely leave this page.
        <span className="mt-4 flex justify-center gap-2">
          <Link href="/account/wallet" className={buttonClass("primary")}>
            My wallet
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
