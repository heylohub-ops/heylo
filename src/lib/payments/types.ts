/** Gateway-agnostic contract for funding the customer wallet. See docs/ARCHITECTURE.md §6. */

export type CreateCheckoutInput = {
  /** wallet_topups.id, also sent to the gateway as the merchant order id. */
  topupId: string;
  /** What the gateway charges, in whole PKR (credit + processing fee). */
  chargedPkr: number;
  /** Where the gateway sends the customer after paying. */
  returnUrl: string;
  /** Where the gateway sends the customer if they back out. */
  cancelUrl: string;
};

export type CheckoutSession = {
  /** Gateway reference stored in wallet_topups.tracker. */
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

export interface PaymentProvider {
  readonly id: string;
  createCheckout(input: CreateCheckoutInput): Promise<CheckoutSession>;
  /** Must verify the signature and throw InvalidSignatureError on a bad one. */
  verifyWebhook(rawBody: string, headers: Headers): Promise<WebhookResult>;
  /** Ask the gateway directly. Used by the return page so a slow webhook doesn't block the customer. */
  fetchStatus(providerRef: string): Promise<StatusResult>;
}

export class InvalidSignatureError extends Error {
  constructor(message = "Invalid webhook signature") {
    super(message);
    this.name = "InvalidSignatureError";
  }
}
