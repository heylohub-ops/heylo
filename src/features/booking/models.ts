import {
  Cake,
  CreditCard,
  Flame,
  Gift,
  Heart,
  Landmark,
  Laugh,
  Moon,
  Smartphone,
  Sparkles,
  Wallet,
  Zap,
  type LucideIcon,
} from "lucide-react";
import type { TalentProfile, TalentService } from "@/data/talent-profile";

/** The subset of a talent profile the checkout needs, so the client bundle stays small. */
export type BookingTalent = Pick<
  TalentProfile,
  | "slug"
  | "name"
  | "firstName"
  | "avatarUrl"
  | "categoryLabel"
  | "rating"
  | "reviewCount"
  | "deliveryHours"
  | "price"
  | "verified"
  | "urgentAvailable"
> & {
  /** Supabase talents.id. Orders can only be placed with real creators. */
  talentId: string;
};

export type OccasionId =
  | "birthday"
  | "love_celebrations"
  | "motivation"
  | "just_because"
  | "eid"
  | "roast"
  | "other";

export type ToneId = "heartfelt" | "funny" | "hype" | "calm";

export type PaymentMethodId = "card" | "jazzcash" | "easypaisa" | "bank";

export type BookingDraft = {
  serviceId: string;
  occasion: OccasionId | "";
  recipientName: string;
  fromName: string;
  isGift: boolean;
  instructions: string;
  tone: ToneId;
  pronunciation: string;
  avoid: string;
  deliveryDate: string;
  allowShare: boolean;
  paymentMethod: PaymentMethodId;
  acceptTerms: boolean;
};

export type BookingOrder = {
  id: string;
  code: string;
  total: number;
  /** "paid" when the order went straight to the creator, "pending_payment" otherwise. */
  status: string;
  deliveryDate: string;
  serviceName: string;
  occasion: string;
  recipientName: string;
};

export const OCCASIONS: { id: OccasionId; label: string; icon: LucideIcon }[] = [
  { id: "birthday", label: "Birthday", icon: Cake },
  { id: "love_celebrations", label: "Love & celebrations", icon: Heart },
  { id: "motivation", label: "Motivation", icon: Zap },
  { id: "just_because", label: "Just because", icon: Sparkles },
  { id: "eid", label: "Eid", icon: Moon },
  { id: "roast", label: "Roast", icon: Flame },
  { id: "other", label: "Something else", icon: Gift },
];

export const TONES: { id: ToneId; label: string; hint: string; icon: LucideIcon }[] = [
  { id: "heartfelt", label: "Heartfelt", hint: "Warm and sincere", icon: Heart },
  { id: "funny", label: "Funny", hint: "Playful, light teasing", icon: Laugh },
  { id: "hype", label: "Hype", hint: "Big energy, loud cheers", icon: Zap },
  { id: "calm", label: "Calm", hint: "Gentle and reassuring", icon: Sparkles },
];

export const PAYMENT_METHODS: {
  id: PaymentMethodId;
  label: string;
  description: string;
  icon: LucideIcon;
}[] = [
  { id: "card", label: "Debit or credit card", description: "Visa and Mastercard", icon: CreditCard },
  { id: "jazzcash", label: "JazzCash", description: "Pay from your JazzCash wallet", icon: Smartphone },
  { id: "easypaisa", label: "easypaisa", description: "Pay from your easypaisa wallet", icon: Wallet },
  { id: "bank", label: "Bank transfer", description: "IBFT from any Pakistani bank", icon: Landmark },
];

/** A creator coupon the customer applied. The server re-checks it when the order is placed. */
export type AppliedPromo = { code: string; label: string; percentOff: number };

export type BookingTotals = {
  subtotal: number;
  fee: number;
  discount: number;
  total: number;
};

/**
 * Preview of what the customer will pay. Mirrors customer_create_booking() in SQL, which is
 * the source of truth: no customer fee at launch, coupon discount rounded to whole PKR.
 */
export function calculateTotals(price: number, percentOff: number | null): BookingTotals {
  const discount = percentOff ? Math.min(price, Math.round((price * percentOff) / 100)) : 0;
  const fee = 0;
  return { subtotal: price, fee, discount, total: Math.max(0, price + fee - discount) };
}

export function occasionLabel(id: OccasionId | ""): string {
  return OCCASIONS.find((occasion) => occasion.id === id)?.label ?? "";
}

export function toneLabel(id: ToneId): string {
  return TONES.find((tone) => tone.id === id)?.label ?? "";
}

export function serviceFor(services: TalentService[], id: string): TalentService {
  return services.find((service) => service.id === id) ?? services[0];
}

/** `YYYY-MM-DD` in the visitor's own timezone, which is what an <input type="date"> expects. */
export function isoDate(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

/** Earliest date a star with this delivery window could realistically deliver. */
export function earliestDeliveryISO(deliveryHours: number): string {
  const date = new Date();
  date.setHours(date.getHours() + Math.max(1, deliveryHours));
  return isoDate(date);
}

export function formatISODate(iso: string): string {
  if (!iso) return "";
  const [year, month, day] = iso.split("-").map(Number);
  if (!year || !month || !day) return "";
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
  }).format(new Date(year, month - 1, day, 12));
}
