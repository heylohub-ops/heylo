import { z } from "zod";

/** Optional https link; empty is fine. */
const optionalUrl = z
  .string()
  .trim()
  .refine((u) => u === "" || (/^https?:\/\//i.test(u) && URL.canParse(u)), "Enter a full link starting with https://");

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
  instagram: optionalUrl,
  youtube: optionalUrl,
  tiktok: optionalUrl,
  extraCategoryIds: z.array(z.string().uuid()).max(3, "Pick up to 3 extra categories"),
});

const whole = (label: string, min: number, max: number) =>
  z.coerce
    .number({ error: `Enter a number for ${label}` })
    .int(`${label} must be a whole number`)
    .min(min, `${label} must be at least ${min}`)
    .max(max, `${label} must be at most ${max}`);

export const MIN_SERVICE_PRICE_PKR = 270;

export const serviceSchema = z.object({
  urgent: z.enum(["true", "false"]).transform((v) => v === "true"),
  price: z.coerce
    .number({ error: "Enter a number for Price" })
    .int("Price must be a whole number")
    .max(10_000_000, "Price must be at most 10000000")
    .refine(
      (v) => v === 0 || v >= MIN_SERVICE_PRICE_PKR,
      `Price must be 0 (Free) or at least PKR ${MIN_SERVICE_PRICE_PKR}`,
    ),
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

export const PAYOUT_METHODS = {
  bank_transfer: "Bank transfer",
  jazzcash: "JazzCash",
  easypaisa: "easypaisa",
  nayapay: "NayaPay",
  raast: "Raast",
} as const;

const MOBILE = /^03\d{9}$/; // 03XXXXXXXXX
const IBAN = /^PK\d{2}[A-Z]{4}\d{16}$/; // PK + 2 check digits + 4-letter bank code + 16 digits

export const payoutAccountSchema = z
  .object({
    method: z.enum(["bank_transfer", "jazzcash", "easypaisa", "nayapay", "raast"]),
    accountTitle: z.string().trim().min(2, "Enter the account holder's name").max(80, "Name is too long"),
    // Spaces and dashes are fine to type; we store the cleaned value.
    accountNumber: z.string().transform((v) => v.replace(/[\s-]/g, "").toUpperCase()),
    bankName: z.string().trim().max(80, "Bank name is too long"),
  })
  .superRefine((v, ctx) => {
    const ok =
      v.method === "bank_transfer"
        ? IBAN.test(v.accountNumber)
        : v.method === "raast"
          ? MOBILE.test(v.accountNumber) || IBAN.test(v.accountNumber)
          : MOBILE.test(v.accountNumber);
    if (!ok) {
      ctx.addIssue({
        code: "custom",
        path: ["accountNumber"],
        message: v.method === "bank_transfer" ? "Enter a valid IBAN, e.g. PK36SCBL0000001123456702" : v.method === "raast" ? "Enter a mobile number (03XXXXXXXXX) or an IBAN" : "Enter a mobile number like 03XXXXXXXXX",
      });
    }
    if (v.method === "bank_transfer" && !v.bankName) ctx.addIssue({ code: "custom", path: ["bankName"], message: "Enter your bank's name" });
  });

export const couponSchema = z.object({
  code: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9_-]{3,20}$/, "Use 3 to 20 letters, numbers, dashes or underscores"),
  discountPct: whole("Discount percentage", 5, 90),
  maxUses: z
    .string()
    .trim()
    .transform((v) => (v === "" ? null : Number(v)))
    .pipe(z.number().int("Max uses must be a whole number").min(1, "Must be at least 1").max(10000, "Keep it under 10,000").nullable()),
  expiresAt: z
    .string()
    .trim()
    .transform((v) => (v === "" ? null : v))
    .refine((v) => {
      if (!v) return true;
      const d = new Date(`${v}T23:59:59+05:00`);
      return !Number.isNaN(d.getTime()) && d.getTime() > Date.now();
    }, "Pick a future expiry date"),
});

export const MIN_PAYOUT_PKR = 1000; // keep in sync with talent_request_payout() in the migration

export const payoutRequestSchema = z.object({
  amount: z.coerce.number({ error: "Enter an amount" }).int("Use a whole number of rupees").min(MIN_PAYOUT_PKR, `The minimum payout is PKR ${MIN_PAYOUT_PKR.toLocaleString("en-PK")}`),
});

export const replySchema = z.object({
  reviewId: z.string().uuid(),
  reply: z.string().trim().max(1000, "Keep your reply under 1000 characters"),
});

export const SAMPLE_TYPES = { "video/mp4": "mp4", "video/quicktime": "mov", "video/webm": "webm" } as const;
export const MAX_SAMPLE_BYTES = 100 * 1024 * 1024; // matches the samples bucket limit
export const MAX_SAMPLES = 6;

export const ticketSchema = z.object({
  subject: z.string().trim().min(3, "Add a short subject").max(120, "Subject is too long"),
  body: z.string().trim().min(10, "Tell us a bit more (at least 10 characters)").max(2000, "Keep it under 2000 characters"),
});
