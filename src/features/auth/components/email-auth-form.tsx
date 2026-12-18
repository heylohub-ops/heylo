"use client";

import { useActionState, useEffect, useState } from "react";
import { KeyRound, Lock, Mail, RotateCw } from "lucide-react";
import { Button, focusRing } from "@/components/ui/button";
import { describedBy, Field, FieldShell, FormAlert, inputClass } from "@/components/ui/field";
import { cn } from "@/lib/utils";
import { sendEmailOtp, signIn, signUp, verifyEmailOtp } from "../actions";

type LoginMethod = "otp" | "password";

export function EmailAuthForm({ mode, next }: { mode: "login" | "signup"; next: string }) {
  const [loginMethod, setLoginMethod] = useState<LoginMethod>("otp");

  if (mode === "signup") {
    return <PasswordAuthForm mode="signup" next={next} />;
  }

  return (
    <div className="grid gap-4">
      <div
        role="tablist"
        aria-label="Email sign-in method"
        className="grid grid-cols-2 rounded-lg border border-border bg-surface-2 p-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={loginMethod === "otp"}
          onClick={() => setLoginMethod("otp")}
          className={cn(
            "inline-flex items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition",
            focusRing,
            loginMethod === "otp" ? "bg-surface text-fg shadow-xs" : "text-muted hover:text-fg",
          )}
        >
          <KeyRound className="size-3.5" aria-hidden />
          Email code
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={loginMethod === "password"}
          onClick={() => setLoginMethod("password")}
          className={cn(
            "inline-flex items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition",
            focusRing,
            loginMethod === "password" ? "bg-surface text-fg shadow-xs" : "text-muted hover:text-fg",
          )}
        >
          <Lock className="size-3.5" aria-hidden />
          Password
        </button>
      </div>

      {loginMethod === "otp" ? <EmailOtpForm next={next} /> : <PasswordAuthForm mode="login" next={next} />}
    </div>
  );
}

function EmailOtpForm({ next }: { next: string }) {
  const [sendState, sendAction, sendPending] = useActionState(sendEmailOtp, undefined);
  const [verifyState, verifyAction, verifyPending] = useActionState(verifyEmailOtp, undefined);
  const [dismissedSentAt, setDismissedSentAt] = useState<number | null>(null);
  const [code, setCode] = useState("");
  const [now, setNow] = useState<number>(0);

  const sentAt = sendState?.otpSent ? (sendState.sentAt ?? null) : null;
  const otpEmail = sentAt !== null && sentAt !== dismissedSentAt ? (sendState?.values?.email ?? null) : null;

  const cooldown =
    sentAt === null || otpEmail === null
      ? 0
      : now < sentAt
        ? 60
        : Math.max(0, 60 - Math.floor((now - sentAt) / 1000));

  useEffect(() => {
    if (sentAt === null || otpEmail === null || cooldown <= 0) return;
    const interval = window.setInterval(() => {
      setNow(Date.now());
    }, 1000);
    return () => window.clearInterval(interval);
  }, [sentAt, otpEmail, cooldown]);

  if (!otpEmail) {
    const errors = sendState?.fieldErrors ?? {};
    const values = sendState?.values ?? {};

    return (
      <form action={sendAction} className="grid gap-4">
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
          hint="We'll email you a one-time code to log in — no password needed."
        />
        {sendState?.error && <FormAlert>{sendState.error}</FormAlert>}
        <Button type="submit" disabled={sendPending} className="w-full">
          <Mail className="size-4" aria-hidden />
          {sendPending ? "Sending code…" : "Send login code"}
        </Button>
      </form>
    );
  }

  const verifyErrors = verifyState?.fieldErrors ?? {};
  const otpId = "field-otp-token";
  const otpHint = "Check your inbox (and spam folder) for the code.";

  return (
    <div className="grid gap-4">
      <div className="flex items-start justify-between gap-3 rounded-lg border border-brand/30 bg-brand-soft/60 px-3.5 py-2.5 text-xs text-fg">
        <div>
          <p className="font-semibold">Code sent to {otpEmail}</p>
          <p className="mt-0.5 text-muted">Enter the digits below to finish logging in.</p>
        </div>
        <button
          type="button"
          onClick={() => {
            setDismissedSentAt(sentAt);
            setCode("");
          }}
          className={cn("shrink-0 rounded-sm font-semibold text-brand hover:underline", focusRing)}
        >
          Change
        </button>
      </div>

      <form action={verifyAction} className="grid gap-4">
        <input type="hidden" name="next" value={next} />
        <input type="hidden" name="email" value={otpEmail} />

        <FieldShell id={otpId} label="Verification code" error={verifyErrors.token} hint={otpHint}>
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
            onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 10))}
            placeholder="••••••"
            aria-invalid={verifyErrors.token ? true : undefined}
            aria-describedby={describedBy(otpId, verifyErrors.token, otpHint)}
            className={cn(inputClass, "text-center font-mono text-lg font-bold tracking-[0.35em]")}
          />
        </FieldShell>

        {verifyState?.error && <FormAlert>{verifyState.error}</FormAlert>}

        <Button type="submit" disabled={verifyPending || code.length < 6} className="w-full">
          {verifyPending ? "Verifying…" : "Verify & log in"}
        </Button>
      </form>

      <form
        action={sendAction}
        onSubmit={() => {
          setCode("");
        }}
        className="grid gap-2"
      >
        <input type="hidden" name="next" value={next} />
        <input type="hidden" name="email" value={otpEmail} />
        {sendState?.error && <FormAlert>{sendState.error}</FormAlert>}
        <button
          type="submit"
          disabled={sendPending || cooldown > 0}
          className={cn(
            "inline-flex items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-semibold text-muted transition hover:text-brand disabled:pointer-events-none disabled:opacity-60",
            focusRing,
          )}
        >
          <RotateCw className={cn("size-3.5", sendPending && "animate-spin")} aria-hidden />
          {sendPending ? "Sending new code…" : cooldown > 0 ? `Resend code in ${cooldown}s` : "Resend code"}
        </button>
      </form>
    </div>
  );
}

function PasswordAuthForm({ mode, next }: { mode: "login" | "signup"; next: string }) {
  const [state, formAction, pending] = useActionState(mode === "login" ? signIn : signUp, undefined);
  const errors = state?.fieldErrors ?? {};
  const values = state?.values ?? {};

  if (state?.message) return <FormAlert tone="success">{state.message}</FormAlert>;

  return (
    <form action={formAction} className="grid gap-4">
      <input type="hidden" name="next" value={next} />
      {mode === "signup" && (
        <Field
          label="Full name"
          name="fullName"
          autoComplete="name"
          required
          defaultValue={values.fullName}
          error={errors.fullName}
        />
      )}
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
      <Field
        label="Password"
        name="password"
        type="password"
        autoComplete={mode === "login" ? "current-password" : "new-password"}
        minLength={mode === "signup" ? 8 : undefined}
        required
        hint={mode === "signup" ? "At least 8 characters" : undefined}
        error={errors.password}
      />
      {state?.error && <FormAlert>{state.error}</FormAlert>}
      <Button type="submit" disabled={pending} className="w-full">
        {pending ? "Please wait…" : mode === "login" ? "Log in" : "Create account"}
      </Button>
    </form>
  );
}
