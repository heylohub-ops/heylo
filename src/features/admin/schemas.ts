import { z } from "zod";

export const decisionSchema = z.object({
  talentId: z.string().uuid(),
  decision: z.enum(["approve", "reject", "suspend"]),
});

export const creatorControlsSchema = z.object({
  talentId: z.string().uuid(),
  isVerified: z.boolean(),
  isFeatured: z.boolean(),
  acceptingRequests: z.boolean(),
  feePctOverride: z
    .string()
    .trim()
    .transform((v) => (v === "" ? null : Number(v)))
    .pipe(
      z
        .number({ error: "Enter a valid percentage" })
        .min(0, "Commission cannot be negative")
        .max(100, "Commission cannot exceed 100%")
        .nullable(),
    ),
});

export const bookingActionSchema = z.object({
  bookingId: z.string().uuid(),
  action: z.enum(["complete", "dispute", "cancel", "refund", "note"]),
  note: z.string().trim().max(500, "Keep note under 500 characters"),
});

export const reviewPaymentSchema = z.object({
  bookingId: z.string().uuid(),
  decision: z.enum(["approve", "reject"]),
  reason: z.string().trim().max(500, "Keep reason under 500 characters"),
});

export const payoutActionSchema = z.object({
  payoutId: z.string().uuid(),
  action: z.enum(["processing", "paid", "failed", "cancelled"]),
  reference: z.string().trim().max(120, "Reference is too long"),
  notes: z.string().trim().max(500, "Notes are too long"),
});

export const ticketUpdateSchema = z.object({
  ticketId: z.string().uuid(),
  status: z.enum(["open", "pending", "resolved", "closed"]),
  priority: z.enum(["low", "normal", "high", "urgent"]),
});

export const categorySchema = z.object({
  id: z.string().uuid().optional().or(z.literal("")),
  name: z.string().trim().min(2, "Enter a category name").max(60, "Name is too long"),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Use lowercase letters, numbers and hyphens only"),
  description: z.string().trim().max(240, "Keep description under 240 characters"),
  icon: z.string().trim().max(40, "Icon name is too long"),
  sortOrder: z.coerce.number({ error: "Enter a number" }).int("Use a whole number").min(0).max(9999),
  active: z.boolean(),
});

export const platformSettingsSchema = z.object({
  platformFeePct: z.coerce
    .number({ error: "Enter a valid commission %" })
    .min(0, "Minimum is 0%")
    .max(100, "Maximum is 100%"),
  autoCompleteHours: z.coerce
    .number({ error: "Enter hours" })
    .int("Use whole hours")
    .min(1, "Minimum 1 hour")
    .max(720, "Maximum 720 hours"),
  disputeWindowHours: z.coerce
    .number({ error: "Enter hours" })
    .int("Use whole hours")
    .min(1, "Minimum 1 hour")
    .max(720, "Maximum 720 hours"),
  serviceFeePct: z.coerce
    .number({ error: "Enter a valid service fee %" })
    .min(0, "Minimum is 0%")
    .max(50, "Maximum is 50%"),
  jazzcashAccountTitle: z.string().trim().max(120, "Keep under 120 characters"),
  jazzcashAccountNumber: z.string().trim().max(60, "Keep under 60 characters"),
  easypaisaAccountTitle: z.string().trim().max(120, "Keep under 120 characters"),
  easypaisaAccountNumber: z.string().trim().max(60, "Keep under 60 characters"),
  bankName: z.string().trim().max(120, "Keep under 120 characters"),
  bankAccountTitle: z.string().trim().max(120, "Keep under 120 characters"),
  bankAccountNumber: z.string().trim().max(60, "Keep under 60 characters"),
  bankIban: z.string().trim().max(60, "Keep under 60 characters"),
  manualPaymentNote: z.string().trim().max(500, "Keep under 500 characters"),
});
