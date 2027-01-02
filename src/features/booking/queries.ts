import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import type { ManualPaymentAccounts } from "@/lib/pricing";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createPublicClient } from "@/lib/supabase/public";

export type BookingFees = {
  /** HEYLO % service fee on the discounted video price (fixed Rs 30 / Rs 50 is added in SQL). */
  serviceFeePct: number;
};

export const DEFAULT_BOOKING_FEES: BookingFees = {
  serviceFeePct: 0,
};

const EMPTY_PAYMENT_ACCOUNTS: ManualPaymentAccounts = {
  jazzcashTitle: "",
  jazzcashNumber: "",
  easypaisaTitle: "",
  easypaisaNumber: "",
  bankName: "",
  bankAccountTitle: "",
  bankAccountNumber: "",
  bankIban: "",
  note: "",
};

/** Public checkout settings. The RPCs recompute every amount, so this only drives the preview. */
export async function getBookingFees(): Promise<BookingFees> {
  "use cache";
  cacheLife("hours");
  cacheTag("platform-settings");

  if (!isSupabaseConfigured) return DEFAULT_BOOKING_FEES;
  const { data } = await createPublicClient()
    .from("platform_settings")
    .select("service_fee_pct")
    .maybeSingle();
  if (!data) return DEFAULT_BOOKING_FEES;
  return {
    serviceFeePct: Number(data.service_fee_pct ?? 0),
  };
}

/** HEYLO deposit account details shown to customers after a creator accepts their request. */
export async function getManualPaymentAccounts(): Promise<ManualPaymentAccounts> {
  "use cache";
  cacheLife("hours");
  cacheTag("platform-settings");

  if (!isSupabaseConfigured) return EMPTY_PAYMENT_ACCOUNTS;
  const { data } = await createPublicClient()
    .from("platform_settings")
    .select(
      "jazzcash_account_title, jazzcash_account_number, easypaisa_account_title, easypaisa_account_number, bank_name, bank_account_title, bank_account_number, bank_iban, manual_payment_note",
    )
    .maybeSingle();
  if (!data) return EMPTY_PAYMENT_ACCOUNTS;
  return {
    jazzcashTitle: data.jazzcash_account_title ?? "",
    jazzcashNumber: data.jazzcash_account_number ?? "",
    easypaisaTitle: data.easypaisa_account_title ?? "",
    easypaisaNumber: data.easypaisa_account_number ?? "",
    bankName: data.bank_name ?? "",
    bankAccountTitle: data.bank_account_title ?? "",
    bankAccountNumber: data.bank_account_number ?? "",
    bankIban: data.bank_iban ?? "",
    note: data.manual_payment_note ?? "",
  };
}
