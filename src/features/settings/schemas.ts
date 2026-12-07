import { z } from "zod";

export const accountProfileSchema = z.object({
  fullName: z.string().trim().min(2, "Enter your name").max(80, "Name is too long"),
  phone: z
    .string()
    .trim()
    .max(24, "Phone number is too long")
    .refine((v) => v === "" || /^[+\d][\d\s-]{6,22}$/.test(v), "Enter a valid phone number"),
});

export const passwordSchema = z
  .object({
    password: z.string().min(8, "Use at least 8 characters").max(72, "Use at most 72 characters"),
    confirmPassword: z.string(),
  })
  .refine((v) => v.password === v.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match",
  });

export const supportTicketSchema = z.object({
  subject: z.string().trim().min(3, "Add a short subject").max(120, "Subject is too long"),
  body: z.string().trim().min(10, "Tell us a bit more (at least 10 characters)").max(2000, "Keep it under 2000 characters"),
  bookingId: z
    .string()
    .trim()
    .transform((v) => (v === "" ? null : v))
    .pipe(z.string().uuid("Pick a valid order").nullable()),
});
