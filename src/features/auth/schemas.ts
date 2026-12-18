import { z } from "zod";

// One schema per form, shared by the client form and the server action.

const email = z.string().trim().toLowerCase().email("Enter a valid email address");

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Enter your password"),
});

export const emailOtpSendSchema = z.object({
  email,
});

export const emailOtpVerifySchema = z.object({
  email,
  token: z
    .string()
    .transform((v) => v.replace(/\s+/g, ""))
    .pipe(z.string().regex(/^\d{6,10}$/, "Enter the verification code from your email")),
});

export const resetPasswordSchema = z
  .object({
    password: z.string().min(8, "Use at least 8 characters").max(72, "Use at most 72 characters"),
    confirmPassword: z.string(),
  })
  .refine((v) => v.password === v.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match",
  });

export const signupSchema = z.object({
  fullName: z.string().trim().min(2, "Enter your name").max(80, "Name is too long"),
  email,
  // 72 is bcrypt's limit; anything longer is silently truncated.
  password: z.string().min(8, "Use at least 8 characters").max(72, "Use at most 72 characters"),
});

export const talentApplicationSchema = z.object({
  displayName: z.string().trim().min(2, "Enter your stage name").max(60, "Name is too long"),
  categoryId: z.string().uuid("Pick a category"),
  headline: z.string().trim().max(80, "Keep it under 80 characters"),
  socialUrl: z
    .string()
    .trim()
    .url("Enter a full link, e.g. https://instagram.com/yourname")
    .refine((u) => /^https?:\/\//i.test(u), "Link must start with https://"),
});

export type FormState =
  | {
      error?: string;
      message?: string;
      otpSent?: boolean;
      otpVerified?: boolean;
      sentAt?: number;
      fieldErrors?: Record<string, string>;
      /** Echoed back so fields keep their values after React resets the form. Never includes passwords. */
      values?: Record<string, string>;
    }
  | undefined;

/** Server actions used by the shared email-code UI. */
export type EmailOtpAction = (prev: FormState, formData: FormData) => Promise<FormState>;

/** First error message per field, e.g. { email: "Enter a valid email address" }. */
export function toFieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    out[key] ??= issue.message;
  }
  return out;
}
