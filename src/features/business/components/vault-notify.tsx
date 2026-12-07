"use client";

import { useState } from "react";
import { ArrowRight, CheckCircle2, Lock } from "lucide-react";
import { buttonClass, focusRing } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function VaultNotify() {
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitted(true);
  }

  if (submitted) {
    return (
      <div
        role="status"
        className="inline-flex items-center gap-2.5 rounded-xl border border-brand/40 bg-brand-soft/80 px-4 py-3 text-sm font-medium text-fg backdrop-blur"
      >
        <CheckCircle2 className="size-4 shrink-0 text-brand" aria-hidden />
        <span>
          Signal received for <span className="font-semibold">{email}</span>. You&apos;ll hear from us before the curtain lifts.
        </span>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex w-full max-w-md flex-col gap-2 rounded-2xl border border-white/15 bg-black/45 p-2 backdrop-blur-md sm:flex-row sm:items-center"
    >
      <label htmlFor="business-early-email" className="sr-only">
        Work email for early access
      </label>
      <div className="flex min-w-0 flex-1 items-center gap-2 pl-2.5">
        <Lock className="size-4 shrink-0 text-brand" aria-hidden />
        <input
          id="business-early-email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Enter work email for the private drop..."
          className={cn(
            "h-10 min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-slate-400",
            focusRing,
          )}
        />
      </div>
      <button type="submit" className={buttonClass("primary", "h-10 shrink-0 rounded-xl px-4 text-xs sm:text-sm")}>
        Request clearance
        <ArrowRight className="size-3.5" aria-hidden />
      </button>
    </form>
  );
}
