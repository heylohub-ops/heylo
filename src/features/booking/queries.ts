import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { DEFAULT_SAFEPAY_FEES, type SafepayFeeSettings } from "@/lib/pricing";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createPublicClient } from "@/lib/supabase/public";

export type BookingFees = SafepayFeeSettings & {
  /** HEYLO % service fee on the discounted video price (fixed Rs 30 / Rs 50 is added in SQL). */
  serviceFeePct: number;
  /** When true, orders are marked paid without a real Safepay charge. */
  testPayments: boolean;
};

export const DEFAULT_BOOKING_FEES: BookingFees = {
  ...DEFAULT_SAFEPAY_FEES,
  serviceFeePct: 0,
  testPayments: false,
};

/** Public checkout settings. The RPCs recompute every amount, so this only drives the preview. */
export async function getBookingFees(): Promise<BookingFees> {
  "use cache";
  cacheLife("hours");
  cacheTag("platform-settings");

  if (!isSupabaseConfigured) return DEFAULT_BOOKING_FEES;
  const { data } = await createPublicClient()
    .from("platform_settings")
    .select("service_fee_pct, safepay_fee_pct, safepay_fee_fixed_pkr, safepay_fee_tax_pct, test_payments_enabled")
    .maybeSingle();
  if (!data) return DEFAULT_BOOKING_FEES;
  return {
    serviceFeePct: Number(data.service_fee_pct ?? 0),
    pct: Number(data.safepay_fee_pct ?? DEFAULT_SAFEPAY_FEES.pct),
    fixedPkr: Number(data.safepay_fee_fixed_pkr ?? DEFAULT_SAFEPAY_FEES.fixedPkr),
    taxPct: Number(data.safepay_fee_tax_pct ?? DEFAULT_SAFEPAY_FEES.taxPct),
    testPayments: Boolean(data.test_payments_enabled),
  };
}
