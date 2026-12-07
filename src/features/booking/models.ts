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
>;

export type OccasionId =
  | "birthday"
  | "love"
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
  email: string;
  allowShare: boolean;
  paymentMethod: PaymentMethodId;
  acceptTerms: boolean;
};

export type BookingOrder = {
  code: string;
  total: number;
  email: string;
  deliveryDate: string;
  serviceName: string;
  occasion: string;
  recipientName: string;
};

export const OCCASIONS: { id: OccasionId; label: string; icon: LucideIcon }[] = [
  { id: "birthday", label: "Birthday", icon: Cake },
  { id: "love", label: "Love & celebrations", icon: Heart },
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

export const SERVICE_FEE_PCT = 5;

export const PROMO_CODES: Record<string, { label: string; percentOff?: number; amountOff?: number }> = {
  HEYLO10: { label: "10% off your first video", percentOff: 10 },
  FIRSTLOVE: { label: "PKR 500 off", amountOff: 500 },
};

export type BookingTotals = {
  subtotal: number;
  fee: number;
  discount: number;
  total: number;
};

export function calculateTotals(price: number, promoCode: string | null): BookingTotals {
  const promo = promoCode ? PROMO_CODES[promoCode] : undefined;
  let discount = 0;
  if (promo?.percentOff) discount = Math.round((price * promo.percentOff) / 100);
  else if (promo?.amountOff) discount = Math.min(promo.amountOff, price);

  const fee = Math.round((price * SERVICE_FEE_PCT) / 100);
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

export function makeOrderCode(): string {
  return `HYL-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
}
