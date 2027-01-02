"use client";

import { useActionState, useState } from "react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Field, FieldShell, FormAlert, describedBy, inputClass } from "@/components/ui/field";
import { submitAccountTicket, updateAccountPassword, updateAccountProfile } from "../actions";
import type { AccountBookingOption, AccountProfile } from "../queries";

export function ProfileSettingsForm({ profile }: { profile: AccountProfile }) {
  const [state, formAction, pending] = useActionState(updateAccountProfile, undefined);
  const errors = state?.fieldErrors ?? {};
  const values = state?.values ?? {};
  const [preview, setPreview] = useState<string | null>(null);
  const avatarSrc = preview ?? profile.avatarUrl;

  return (
    <form action={formAction} className="grid gap-4">
      <div className="flex flex-wrap items-center gap-4">
        <div className="relative size-16 shrink-0 overflow-hidden rounded-full border border-border bg-surface-2">
          {avatarSrc ? (
            <Image src={avatarSrc} alt={profile.fullName ?? "Profile photo"} fill sizes="64px" className="object-cover" />
          ) : (
            <span className="grid size-full place-items-center text-lg font-bold text-muted">
              {(profile.fullName ?? profile.email ?? "H").slice(0, 1).toUpperCase()}
            </span>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <label htmlFor="field-avatar" className="block text-sm font-medium text-fg">
            Profile photo
          </label>
          <input
            id="field-avatar"
            name="avatar"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => {
              const f = e.target.files?.[0];
              setPreview(f ? URL.createObjectURL(f) : null);
            }}
            className="mt-1.5 block w-full max-w-full min-w-0 text-xs text-muted file:mr-3 file:rounded-md file:border file:border-border file:bg-surface-2 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-fg hover:file:border-brand"
          />
          {errors.avatar ? (
            <p className="mt-1 text-xs text-red-500">{errors.avatar}</p>
          ) : (
            <p className="mt-1 text-xs text-muted">JPG, PNG or WebP up to 5 MB.</p>
          )}
        </div>
      </div>

      <Field
        label="Full name"
        name="fullName"
        required
        defaultValue={values.fullName ?? profile.fullName ?? ""}
        placeholder="Your name"
        error={errors.fullName}
      />

      <Field
        label="Email address"
        name="emailDisplay"
        type="email"
        disabled
        defaultValue={profile.email ?? ""}
        hint="Managed by your login provider."
      />

      <Field
        label="Phone number"
        name="phone"
        type="tel"
        inputMode="tel"
        defaultValue={values.phone ?? profile.phone ?? ""}
        placeholder="+92 300 1234567"
        hint="Optional. Used only for order or account support."
        error={errors.phone}
      />

      {state?.error && <FormAlert tone="error">{state.error}</FormAlert>}
      {state?.message && <FormAlert tone="success">{state.message}</FormAlert>}

      <div className="flex justify-end">
        <Button type="submit" disabled={pending} className="w-full sm:w-auto">
          {pending ? "Saving..." : "Save details"}
        </Button>
      </div>
    </form>
  );
}

export function PasswordSettingsForm() {
  const [state, formAction, pending] = useActionState(updateAccountPassword, undefined);
  const errors = state?.fieldErrors ?? {};

  return (
    <form action={formAction} className="grid gap-4">
      <Field
        label="New password"
        name="password"
        type="password"
        autoComplete="new-password"
        required
        placeholder="At least 8 characters"
        error={errors.password}
      />
      <Field
        label="Confirm new password"
        name="confirmPassword"
        type="password"
        autoComplete="new-password"
        required
        placeholder="Repeat password"
        error={errors.confirmPassword}
      />

      {state?.error && <FormAlert tone="error">{state.error}</FormAlert>}
      {state?.message && <FormAlert tone="success">{state.message}</FormAlert>}

      <div className="flex justify-end">
        <Button type="submit" variant="outline" disabled={pending} className="w-full sm:w-auto">
          {pending ? "Updating..." : "Update password"}
        </Button>
      </div>
    </form>
  );
}

export function SupportTicketForm({ bookings }: { bookings: AccountBookingOption[] }) {
  const [state, formAction, pending] = useActionState(submitAccountTicket, undefined);
  const errors = state?.fieldErrors ?? {};
  const values = state?.values ?? {};

  return (
    <form action={formAction} className="grid gap-4">
      {bookings.length > 0 && (
        <FieldShell id="field-bookingId" label="Related order (optional)" error={errors.bookingId}>
          <select
            id="field-bookingId"
            name="bookingId"
            defaultValue={values.bookingId ?? ""}
            aria-describedby={describedBy("field-bookingId", errors.bookingId)}
            className={inputClass}
          >
            <option value="">General account question</option>
            {bookings.map((b) => (
              <option key={b.id} value={b.id}>
                {b.refCode} · {b.serviceTitle}
              </option>
            ))}
          </select>
        </FieldShell>
      )}

      <Field
        label="Subject"
        name="subject"
        required
        defaultValue={values.subject ?? ""}
        placeholder="e.g. Question about an order or account"
        error={errors.subject}
      />

      <FieldShell id="field-body" label="Message" error={errors.body}>
        <textarea
          id="field-body"
          name="body"
          rows={4}
          required
          maxLength={2000}
          defaultValue={values.body ?? ""}
          placeholder="Describe what you need help with..."
          aria-invalid={errors.body ? true : undefined}
          aria-describedby={describedBy("field-body", errors.body)}
          className={`${inputClass} h-auto py-2.5`}
        />
      </FieldShell>

      {state?.error && <FormAlert tone="error">{state.error}</FormAlert>}
      {state?.message && <FormAlert tone="success">{state.message}</FormAlert>}

      <div className="flex justify-end">
        <Button type="submit" disabled={pending} className="w-full sm:w-auto">
          {pending ? "Sending..." : "Send support request"}
        </Button>
      </div>
    </form>
  );
}
