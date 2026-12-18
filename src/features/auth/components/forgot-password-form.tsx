"use client";

import { useActionState, useState } from "react";
import { Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, FormAlert } from "@/components/ui/field";
import { completePasswordReset, sendPasswordResetOtp, verifyPasswordResetOtp } from "../actions";
import { OtpCodeForm } from "./email-auth-form";

export function ForgotPasswordForm({
  next,
  initialStep = "email",
}: {
  next: string;
  initialStep?: "email" | "reset";
}) {
  const [formKey, setFormKey] = useState(0);

  if (initialStep === "reset") {
    return <NewPasswordForm next={next} />;
  }

  return (
    <ForgotPasswordFlow
      key={formKey}
      next={next}
      onStartOver={() => setFormKey((value) => value + 1)}
    />
  );
}

function ForgotPasswordFlow({ next, onStartOver }: { next: string; onStartOver: () => void }) {
  const [sendState, sendAction, sendPending] = useActionState(sendPasswordResetOtp, undefined);
  const errors = sendState?.fieldErrors ?? {};
  const values = sendState?.values ?? {};

  if (sendState?.otpSent && sendState.values?.email) {
    return (
      <OtpCodeForm
        email={sendState.values.email}
        next={next}
        sentAt={sendState.sentAt ?? 0}
        message={sendState.message}
        verifyAction={verifyPasswordResetOtp}
        resendAction={sendPasswordResetOtp}
        verifyLabel="Verify code"
        onBack={onStartOver}
        renderVerified={() => <NewPasswordForm next={next} />}
      />
    );
  }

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
        hint="Enter the email on your HEYLO account and we'll send a verification code."
      />
      {sendState?.error && <FormAlert>{sendState.error}</FormAlert>}
      <Button type="submit" disabled={sendPending} className="w-full">
        <Mail className="size-4" aria-hidden />
        {sendPending ? "Sending code…" : "Send reset code"}
      </Button>
    </form>
  );
}

function NewPasswordForm({ next }: { next: string }) {
  const [state, formAction, pending] = useActionState(completePasswordReset, undefined);
  const errors = state?.fieldErrors ?? {};

  return (
    <form action={formAction} className="grid gap-4">
      <input type="hidden" name="next" value={next} />
      <FormAlert tone="success">Code verified. Choose a new password for your account.</FormAlert>
      <Field
        label="New password"
        name="password"
        type="password"
        autoComplete="new-password"
        minLength={8}
        required
        autoFocus
        hint="At least 8 characters"
        error={errors.password}
      />
      <Field
        label="Confirm new password"
        name="confirmPassword"
        type="password"
        autoComplete="new-password"
        minLength={8}
        required
        error={errors.confirmPassword}
      />
      {state?.error && <FormAlert>{state.error}</FormAlert>}
      <Button type="submit" disabled={pending} className="w-full">
        {pending ? "Saving password…" : "Update password"}
      </Button>
    </form>
  );
}
