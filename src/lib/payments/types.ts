/** Gateway-agnostic contract for customer order payments. See docs/ARCHITECTURE.md §6. */

export type CreateCheckoutInput = {
  /** bookings.id, also sent to the gateway as the merchant order id. */
  bookingId: string;
  /** What the gateway charges, in whole PKR (video + HEYLO fee + Safepay fee/tax). */
  chargedPkr: number;
  /** Where the gateway sends the customer after paying. */
  returnUrl: string;
  /** Where the gateway sends the customer if they back out. */
  cancelUrl: string;
};

export type CheckoutSession = {
  /** Gateway reference stored on payments.provider_ref. */
  providerRef: string;
  redirectUrl: string;
};

export type PaymentState = "succeeded" | "failed" | "pending";

export type WebhookResult = {
  /** Unique id of this delivery, for dedupe. */
  eventId: string;
  type: string;
  providerRef: string | null;
  state: PaymentState | "ignored";
  /** Amount the gateway reports, in paisa, when present. */
  amountPaisa: number | null;
  raw: unknown;
};

export type StatusResult = {
  state: PaymentState;
  amountPaisa: number | null;
  raw: unknown;
};

export type RefundInput = {
  /** Original charge tracker. */
  providerRef: string;
  /** Amount to refund to the customer, in whole PKR. Partial refunds are allowed. */
  amountPkr: number;
};

export type RefundResult = {
  /** "succeeded" when the gateway accepted the refund. */
  state: "succeeded" | "failed" | "pending";
  /** Gateway reference for the refund, when it differs from the charge tracker. */
  providerRef: string | null;
  raw: unknown;
};

export interface PaymentProvider {
  readonly id: string;
  createCheckout(input: CreateCheckoutInput): Promise<CheckoutSession>;
  /** Must verify the signature and throw InvalidSignatureError on a bad one. */
  verifyWebhook(rawBody: string, headers: Headers): Promise<WebhookResult>;
  /** Ask the gateway directly. Used by the return page so a slow webhook doesn't block the customer. */
  fetchStatus(providerRef: string): Promise<StatusResult>;
  /** Send a full or partial refund back to the customer's payment method. */
  refund(input: RefundInput): Promise<RefundResult>;
}

export class InvalidSignatureError extends Error {
  constructor(message = "Invalid webhook signature") {
    super(message);
    this.name = "InvalidSignatureError";
  }
}
