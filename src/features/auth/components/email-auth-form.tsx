"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Field, FormAlert } from "@/components/ui/field";
import { signIn, signUp } from "../actions";

export function EmailAuthForm({ mode, next }: { mode: "login" | "signup"; next: string }) {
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
