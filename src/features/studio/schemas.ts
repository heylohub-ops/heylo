import { z } from "zod";

export const profileSchema = z.object({
  displayName: z.string().trim().min(2, "Enter your stage name").max(60, "Name is too long"),
  headline: z.string().trim().max(80, "Keep it under 80 characters"),
  bio: z.string().trim().max(600, "Keep it under 600 characters"),
  categoryId: z.string().uuid("Pick a category"),
  socialUrl: z
    .string()
    .trim()
    .url("Enter a full link, e.g. https://instagram.com/yourname")
    .refine((u) => /^https?:\/\//i.test(u), "Link must start with https://"),
});

const whole = (label: string, min: number, max: number) =>
  z.coerce
    .number({ error: `Enter a number for ${label}` })
    .int(`${label} must be a whole number`)
    .min(min, `${label} must be at least ${min}`)
    .max(max, `${label} must be at most ${max}`);

export const serviceSchema = z.object({
  urgent: z.enum(["true", "false"]).transform((v) => v === "true"),
  price: whole("Price", 100, 10_000_000),
  // Standard uses hours, urgent uses minutes (matches services_delivery_window_chk).
  deliveryValue: whole("Delivery time", 1, 24 * 14),
  dailyLimit: z
    .string()
    .trim()
    .transform((v) => (v === "" ? null : Number(v)))
    .pipe(z.number().int("Daily limit must be a whole number").min(1, "Daily limit must be at least 1").max(1000).nullable()),
  active: z.boolean(),
});

export const IMAGE_TYPES = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" } as const;
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // matches the avatars bucket limit

export const respondSchema = z.object({
  bookingId: z.string().uuid(),
  decision: z.enum(["accept", "decline"]),
  reason: z.string().trim().max(500, "Keep the reason under 500 characters"),
});

export const VIDEO_TYPES = { "video/mp4": "mp4", "video/quicktime": "mov", "video/webm": "webm" } as const;
export const MAX_VIDEO_BYTES = 500 * 1024 * 1024; // matches the deliveries bucket limit
