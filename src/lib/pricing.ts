/**
 * Checkout pricing helpers. Mirrors customer_start_booking() in Postgres, which stays the source of truth.
 */

export type ManualPaymentAccounts = {
  jazzcashTitle: string;
  jazzcashNumber: string;
  easypaisaTitle: string;
  easypaisaNumber: string;
  bankName: string;
  bankAccountTitle: string;
  bankAccountNumber: string;
  bankIban: string;
  note: string;
};

/** What the customer gets back on a full refund: 100% of what they paid. */
export function refundDueFor(charged: number): number {
  return Math.max(0, Math.round(charged));
}

/** HEYLO percentage service fee on the discounted video price, rounded to whole PKR. */
export function serviceFeeFor(subtotal: number, serviceFeePct: number): number {
  return Math.round((Math.max(0, subtotal) * serviceFeePct) / 100);
}
