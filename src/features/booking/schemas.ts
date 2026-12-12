import { z } from "zod";
import { MAX_INSTRUCTIONS } from "./models";

export const OCCASION_IDS = [
  "birthday",
  "love_celebrations",
  "motivation",
  "just_because",
  "eid",
  "roast",
  "advice",
  "shoutout",
  "other",
] as const;

export const TONE_IDS = ["heartfelt", "funny", "hype", "calm"] as const;

const optionalText = (max: number) => z.string().trim().max(max).default("");

/** What the checkout sends. Prices are never part of it: the server reads them from the service. */
export const placeOrderSchema = z.object({
  serviceId: z.string().uuid("Pick a service"),
  occasion: z.enum(OCCASION_IDS, { message: "Pick the occasion" }),
  recipientName: z.string().trim().min(1, "Tell us who the video is for").max(80, "Name is too long"),
  fromName: optionalText(80),
  isGift: z.boolean(),
  instructions: z
    .string()
    .trim()
    .min(20, "Add a little more detail (at least 20 characters)")
    .max(MAX_INSTRUCTIONS, `Keep the instructions within ${MAX_INSTRUCTIONS} characters`),
  tone: z.enum(TONE_IDS),
  avoid: optionalText(200),
  deliveryDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a delivery date"),
  couponCode: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9_-]{0,20}$/, "That promo code isn't valid")
    .default(""),
  acceptTerms: z.literal(true, { message: "Please accept the terms and refund policy" }),
});

export type PlaceOrderInput = z.input<typeof placeOrderSchema>;
