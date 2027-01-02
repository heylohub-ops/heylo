import { z } from "zod";

export const reviewOrderSchema = z.object({
  bookingId: z.string().uuid(),
  rating: z.coerce.number().int().min(1, "Pick a rating from 1 to 5 stars").max(5, "Pick a rating from 1 to 5 stars"),
  body: z.string().trim().max(1000, "Keep your review under 1000 characters"),
});

export const disputeOrderSchema = z.object({
  bookingId: z.string().uuid(),
  reason: z.string().trim().min(5, "Tell us what went wrong (at least 5 characters)").max(500, "Keep it under 500 characters"),
});

export const cancelOrderSchema = z.object({
  bookingId: z.string().uuid(),
  reason: z.string().trim().max(500, "Keep the reason under 500 characters"),
});

export const orderHelpSchema = z.object({
  bookingId: z.string().uuid(),
  subject: z.string().trim().min(3, "Add a short subject").max(120, "Subject is too long"),
  body: z.string().trim().min(10, "Tell us a bit more (at least 10 characters)").max(2000, "Keep it under 2000 characters"),
});

export const submitPaymentProofSchema = z.object({
  bookingId: z.string().uuid(),
  method: z.enum(["jazzcash", "easypaisa", "card"]),
  transactionId: z
    .string()
    .trim()
    .min(3, "Enter a valid Transaction ID (at least 3 characters)")
    .max(120, "Transaction ID is too long"),
  proofPath: z.string().trim().min(5, "Upload a payment screenshot"),
});
