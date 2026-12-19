"use client";

import { useActionState, useEffect, useState } from "react";
import Link from "next/link";
import { RotateCw } from "lucide-react";
import { Button, focusRing } from "@/components/ui/button";
import { describedBy, Field, FieldShell, FormAlert, inputClass } from "@/components/ui/field";
import { cn } from "@/lib/utils";
import { resendSignupOtp, signIn, signUp, verifySignupOtp } from "../actions";
import type { EmailOtpAction } from "../schemas";

export function EmailAuthForm({ mode, next }: { mode: "login" | "signup"; next: string }) {
  if (mode === "signup") {
    return <SignupAuthForm next={next} />;
  }

  return <PasswordAuthForm next={next} />;
}

function SignupAuthForm({ next }: { next: string }) {
  // Remounting clears the completed signup state when someone chooses another email.
  const [formKey, setFormKey] = useState(0);

  return (
    <SignupPasswordForm key={formKey} next={next} onStartOver={() => setFormKey((value) => value + 1)} />
  );
}

function SignupPasswordForm({ next, onStartOver }: { next: string; onStartOver: () => void }) {
  const [state, formAction, pending] = useActionState(signUp, undefined);
  const errors = state?.fieldErrors ?? {};
  const values = state?.values ?? {};

  if (state?.otpSent && state.values?.email) {
    return (
      <OtpCodeForm
        email={state.values.email}
        next={next}
        sentAt={state.sentAt ?? 0}
        message={state.message}
        verifyAction={verifySignupOtp}
        resendAction={resendSignupOtp}
        verifyLabel="Verify & create account"
        onBack={onStartOver}
      />
    );
  }

  return (
    <form action={formAction} className="grid gap-4">
      <input type="hidden" name="next" value={next} />
      <Field
        label="Full name"
        name="fullName"
        autoComplete="name"
        required
        defaultValue={values.fullName}
        error={errors.fullName}
      />
      <Field
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        inputMode="email"
        required
        defaultValue={values.email}
        error={errors.email}
        hint="We'll email you a code to verify your address before your account is created."
      />
      <Field
        label="Password"
        name="password"
        type="password"
        autoComplete="new-password"
        minLength={8}
        required
        hint="At least 8 characters"
        error={errors.password}
      />
      {state?.error && <FormAlert>{state.error}</FormAlert>}
      <Button type="submit" disabled={pending} className="w-full">
        {pending ? "Sending code…" : "Send verification code"}
      </Button>
    </form>
  );
}

export function OtpCodeForm({
  email,
  next,
  sentAt,
  message,
  verifyAction,
  resendAction,
  verifyLabel,
  onBack,
  renderVerified,
}: {
  email: string;
  next: string;
  sentAt: number;
  message?: string;
  verifyAction: EmailOtpAction;
  resendAction: EmailOtpAction;
  verifyLabel: string;
  onBack: () => void;
  renderVerified?: (verifiedEmail: string) => React.ReactNode;
}) {
  const [verifyState, verifyFormAction, verifyPending] = useActionState(verifyAction, undefined);
  const [resendState, resendFormAction, resendPending] = useActionState(resendAction, undefined);
  const [code, setCode] = useState("");
  const [now, setNow] = useState(() => Date.now());

  const latestSentAt = resendState?.otpSent ? (resendState.sentAt ?? sentAt) : sentAt;
  const cooldown = Math.max(0, 60 - Math.floor((now - latestSentAt) / 1000));

  useEffect(() => {
    if (cooldown <= 0) return;
    const interval = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(interval);
  }, [cooldown, latestSentAt]);

  if (verifyState?.otpVerified && renderVerified) {
    return <>{renderVerified(verifyState.values?.email ?? email)}</>;
  }

  const errors = verifyState?.fieldErrors ?? {};
  const otpId = "field-otp-token";
  const otpHint = "Check your inbox (and spam folder) for the code.";
  const bannerMessage = resendState?.message ?? message;

  return (
    <div className="grid gap-4">
      <div className="flex items-start justify-between gap-3 rounded-lg border border-brand/30 bg-brand-soft/60 px-3.5 py-2.5 text-xs text-fg">
        <div>
          <p className="font-semibold">Code sent to {email}</p>
          <p className="mt-0.5 text-muted">Enter the code below to continue.</p>
        </div>
        <button
          type="button"
          onClick={() => {
            onBack();
            setCode("");
          }}
          className={cn("shrink-0 rounded-sm font-semibold text-brand hover:underline", focusRing)}
        >
          Change
        </button>
      </div>

      {bannerMessage && !resendState?.error ? <FormAlert tone="success">{bannerMessage}</FormAlert> : null}

      <form action={verifyFormAction} className="grid gap-4">
        <input type="hidden" name="next" value={next} />
        <input type="hidden" name="email" value={email} />

        <FieldShell id={otpId} label="Verification code" error={errors.token} hint={otpHint}>
          <input
            id={otpId}
            name="token"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]*"
            maxLength={10}
            required
            autoFocus
            value={code}
            onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 10))}
            placeholder="••••••••"
            aria-invalid={errors.token ? true : undefined}
            aria-describedby={describedBy(otpId, errors.token, otpHint)}
            className={cn(inputClass, "text-center font-mono text-lg font-bold tracking-[0.35em]")}
          />
        </FieldShell>

        {verifyState?.error && <FormAlert>{verifyState.error}</FormAlert>}

        <Button type="submit" disabled={verifyPending || code.length < 6} className="w-full">
          {verifyPending ? "Verifying…" : verifyLabel}
        </Button>
      </form>

      <form
        action={resendFormAction}
        onSubmit={() => {
          setCode("");
        }}
        className="grid gap-2"
      >
        <input type="hidden" name="next" value={next} />
        <input type="hidden" name="email" value={email} />
        {resendState?.error && <FormAlert>{resendState.error}</FormAlert>}
        <button
          type="submit"
          disabled={resendPending || cooldown > 0}
          className={cn(
            "inline-flex items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-semibold text-muted transition hover:text-brand disabled:pointer-events-none disabled:opacity-60",
            focusRing,
          )}
        >
          <RotateCw className={cn("size-3.5", resendPending && "animate-spin")} aria-hidden />
          {resendPending ? "Sending new code…" : cooldown > 0 ? `Resend code in ${cooldown}s` : "Resend code"}
        </button>
      </form>
    </div>
  );
}

function PasswordAuthForm({ next }: { next: string }) {
  const [state, formAction, pending] = useActionState(signIn, undefined);

  // Clear stale form state restored from the browser's back/forward cache (bfcache).
  // Without this, an old "Invalid email or password" error can linger after
  // navigating away and back.
  useEffect(() => {
    const handlePageShow = (event: PageTransitionEvent) => {
      if (event.persisted) {
        window.location.reload();
      }
    };
    window.addEventListener("pageshow", handlePageShow);
    return () => window.removeEventListener("pageshow", handlePageShow);
  }, []);
  const errors = state?.fieldErrors ?? {};
  const values = state?.values ?? {};
  const passwordId = "field-password";
  const forgotHref = next !== "/" ? `/forgot-password?next=${encodeURIComponent(next)}` : "/forgot-password";

  return (
    <form action={formAction} className="grid gap-4">
      <input type="hidden" name="next" value={next} />
      <Field
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        inputMode="email"
        required
        defaultValue={values.email}
        error={errors.email}
      />
      <div className="grid gap-1.5">
        <div className="flex items-center justify-between gap-2">
          <label htmlFor={passwordId} className="text-sm font-medium text-fg">
            Password
          </label>
          <Link href={forgotHref} className={cn("rounded-sm text-xs font-semibold text-brand hover:underline", focusRing)}>
            Forgot password?
          </Link>
        </div>
        <input
          id={passwordId}
          name="password"
          type="password"
          autoComplete="current-password"
          required
          aria-invalid={errors.password ? true : undefined}
          aria-describedby={describedBy(passwordId, errors.password)}
          className={inputClass}
        />
        {errors.password && (
          <p id={`${passwordId}-error`} className="text-xs text-red-500">
            {errors.password}
          </p>
        )}
      </div>
      {state?.error && <FormAlert>{state.error}</FormAlert>}
      <Button type="submit" disabled={pending} className="w-full">
        {pending ? "Please wait…" : "Log in"}
      </Button>
    </form>
  );
}
