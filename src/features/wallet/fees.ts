/**
 * Fee maths shared by checkout and the wallet page. Mirrors the SQL in
 * customer_start_topup() / customer_create_booking(), which stay the source of truth.
 */

export type TopupQuote = { credit: number; fee: number; charged: number };

/** Gross up a top-up so the platform nets `credit` after the gateway's % + fixed fee. */
export function quoteTopup(credit: number, feePct: number, feeFixed: number): TopupQuote {
  const safeCredit = Math.max(0, Math.floor(credit));
  if (!safeCredit) return { credit: 0, fee: 0, charged: 0 };
  const charged = Math.ceil((safeCredit + feeFixed) / (1 - feePct / 100));
  return { credit: safeCredit, fee: charged - safeCredit, charged };
}

/** Service fee on an order: % of the subtotal after discount, rounded to whole PKR. */
export function serviceFeeFor(subtotal: number, serviceFeePct: number): number {
  return Math.round((Math.max(0, subtotal) * serviceFeePct) / 100);
}
