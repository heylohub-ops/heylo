/**
 * Checkout pricing and refund maths. Mirrors safepay_charge_total(), safepay_kept_fee()
 * and customer_start_booking() in supabase/migrations/20261219000000_direct_safepay_checkout.sql,
 * which stay the source of truth.
 */

export type SafepayFeeSettings = {
  /** Safepay % charge per payment (2.9 domestic cards). */
  pct: number;
  /** Safepay fixed charge per payment in PKR (30). */
  fixedPkr: number;
  /** Tax % Safepay adds on its fee (Punjab 16). */
  taxPct: number;
};

export const DEFAULT_SAFEPAY_FEES: SafepayFeeSettings = { pct: 2.9, fixedPkr: 30, taxPct: 16 };

/** What Safepay keeps from a charge of `charged` PKR: fee + tax on the fee. */
export function safepayKeptFee(charged: number, fees: SafepayFeeSettings): number {
  if (!Number.isFinite(charged) || charged <= 0) return 0;
  const fee = Math.round((charged * fees.pct) / 100 + fees.fixedPkr);
  return fee + Math.round((fee * fees.taxPct) / 100);
}

/**
 * Total to charge the customer so the platform keeps `base` after Safepay takes its
 * fee and the tax on that fee. Grossed up, rounded up to whole rupees.
 */
export function safepayChargeTotal(base: number, fees: SafepayFeeSettings): number {
  if (!Number.isFinite(base) || base <= 0) return 0;
  const mult = 1 + fees.taxPct / 100;
  let total = Math.ceil((base + fees.fixedPkr * mult) / (1 - (fees.pct / 100) * mult));
  while (total - safepayKeptFee(total, fees) < base) total += 1;
  return total;
}

/** What the customer gets back when a paid order is cancelled: paid minus Safepay's kept fee. */
export function refundDueFor(charged: number, fees: SafepayFeeSettings): number {
  return Math.max(0, Math.round(charged) - safepayKeptFee(charged, fees));
}

/** HEYLO percentage service fee on the discounted video price, rounded to whole PKR. */
export function serviceFeeFor(subtotal: number, serviceFeePct: number): number {
  return Math.round((Math.max(0, subtotal) * serviceFeePct) / 100);
}
