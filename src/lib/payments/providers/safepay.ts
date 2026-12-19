import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import {
  InvalidSignatureError,
  type CheckoutSession,
  type CreateCheckoutInput,
  type PaymentProvider,
  type PaymentState,
  type RefundInput,
  type RefundResult,
  type StatusResult,
  type WebhookResult,
} from "../types";

/**
 * Safepay (getsafepay.pk) hosted checkout, v3 payment sessions.
 *
 * Flow: create a payment session (returns a tracker) -> get a short-lived passport token ->
 * send the customer to the hosted checkout with both -> Safepay redirects back with
 * ?tracker=... and posts a signed `payment.succeeded` webhook.
 *
 * These are the same calls the official @sfpy/node-core SDK makes. We use fetch directly
 * to avoid pulling axios into the server bundle.
 */

type SafepayEnv = "sandbox" | "production";

const API_HOST: Record<SafepayEnv, string> = {
  sandbox: "https://sandbox.api.getsafepay.com",
  production: "https://api.getsafepay.com",
};

const CHECKOUT_HOST: Record<SafepayEnv, string> = {
  sandbox: "https://sandbox.api.getsafepay.com/embedded/",
  production: "https://getsafepay.com/embedded/",
};

function config() {
  const env: SafepayEnv = process.env.SAFEPAY_ENV === "production" ? "production" : "sandbox";
  const apiKey = process.env.SAFEPAY_API_KEY ?? "";
  const secretKey = process.env.SAFEPAY_SECRET_KEY ?? "";
  const webhookSecret = process.env.SAFEPAY_WEBHOOK_SECRET ?? "";
  // Card processor configured on the merchant account: CYBERSOURCE or MPGS.
  const intent = process.env.SAFEPAY_INTENT || "CYBERSOURCE";
  return { env, apiKey, secretKey, webhookSecret, intent };
}

export function isSafepayConfigured() {
  const c = config();
  return Boolean(c.apiKey && c.secretKey);
}

async function call<T = unknown>(method: "GET" | "POST", path: string, body?: unknown): Promise<T> {
  const { env, secretKey } = config();
  const res = await fetch(`${API_HOST[env]}${path}`, {
    method,
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      "x-sfpy-merchant-secret": secretKey,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  });
  const text = await res.text();
  let json: unknown = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    // fall through with the raw text in the error below
  }
  if (!res.ok) {
    throw new Error(`Safepay ${method} ${path} failed (${res.status}): ${text.slice(0, 300)}`);
  }
  return json as T;
}

const toPaisa = (pkr: number) => Math.round(pkr * 100);

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === "object" && v !== null;
const str = (v: unknown) => (typeof v === "string" && v ? v : null);
const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);

/** `tracker` shows up either as a token string or as an object with `token`. */
function trackerToken(v: unknown): string | null {
  return str(v) ?? (isObj(v) ? str(v.token) : null);
}

function mapTrackerState(state: string | null): PaymentState {
  if (state === "TRACKER_ENDED") return "succeeded";
  if (state === "TRACKER_CANCELLED" || state === "TRACKER_EXPIRED" || state === "TRACKER_VOIDED") return "failed";
  return "pending";
}

function safeEqualHex(a: string, b: string) {
  const ab = Buffer.from(a, "utf8");
  const bb = Buffer.from(b, "utf8");
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

export const safepayProvider: PaymentProvider = {
  id: "safepay",

  async createCheckout(input: CreateCheckoutInput): Promise<CheckoutSession> {
    const { env, apiKey, intent } = config();

    const session = await call<{ data?: { tracker?: unknown } }>("POST", "/order/payments/v3/", {
      merchant_api_key: apiKey,
      intent,
      mode: "payment",
      entry_mode: "raw",
      currency: "PKR",
      amount: toPaisa(input.chargedPkr),
      metadata: { order_id: input.bookingId, source: "hosted" },
    });
    const tracker = trackerToken(session?.data?.tracker);
    if (!tracker) throw new Error("Safepay did not return a tracker");

    const passport = await call<{ data?: unknown }>("POST", "/client/passport/v1/token");
    const tbt = str(passport?.data) ?? (isObj(passport?.data) ? str(passport.data.token) : null);
    if (!tbt) throw new Error("Safepay did not return a passport token");

    const params = new URLSearchParams({
      environment: env,
      tbt,
      tracker,
      source: "hosted",
      order_id: input.bookingId,
      redirect_url: input.returnUrl,
      cancel_url: input.cancelUrl,
    });
    return { providerRef: tracker, redirectUrl: `${CHECKOUT_HOST[env]}?${params}` };
  },

  async verifyWebhook(rawBody: string, headers: Headers): Promise<WebhookResult> {
    const { webhookSecret } = config();
    if (!webhookSecret) throw new Error("SAFEPAY_WEBHOOK_SECRET is not set");

    const signature = (headers.get("x-sfpy-signature") ?? "").trim().toLowerCase();
    if (!signature) throw new InvalidSignatureError("Missing X-SFPY-SIGNATURE");

    let payload: Obj;
    try {
      const parsed: unknown = JSON.parse(rawBody);
      if (!isObj(parsed)) throw new Error("not an object");
      payload = parsed;
    } catch {
      throw new InvalidSignatureError("Body is not JSON");
    }

    // HMAC-SHA512 with the endpoint's shared secret. Safepay's docs are vague on whether
    // the raw body or the `data` object is signed, so accept either. Both need the secret.
    const candidates = [rawBody];
    if (payload.data !== undefined) candidates.push(JSON.stringify(payload.data));
    const valid = candidates.some((content) =>
      safeEqualHex(createHmac("sha512", webhookSecret).update(content).digest("hex"), signature),
    );
    if (!valid) throw new InvalidSignatureError();

    const type = str(payload.type) ?? "unknown";
    const data = isObj(payload.data) ? payload.data : {};
    const providerRef = trackerToken(data.tracker) ?? str(data.token);
    const amountPaisa = num(data.amount) ?? (isObj(data.amount) ? num(data.amount.amount) : null);
    const eventId = str(payload.token) ?? `${type}:${providerRef ?? "none"}:${createHash("sha256").update(rawBody).digest("hex")}`;

    let state: WebhookResult["state"] = "ignored";
    if (type === "payment.succeeded" || type === "payment:succeeded") state = "succeeded";
    else if (type === "payment.failed" || type === "payment:failed") state = "failed";

    return { eventId, type, providerRef, state, amountPaisa, raw: payload };
  },

  async fetchStatus(providerRef: string): Promise<StatusResult> {
    const res = await call<{ data?: unknown }>(
      "GET",
      `/reporter/api/v1/payments/${encodeURIComponent(providerRef)}`,
    );
    const data = isObj(res?.data) ? res.data : {};
    const tracker = isObj(data.tracker) ? data.tracker : data;
    const state = str(tracker.state);
    const totals = isObj(tracker.purchase_totals) ? tracker.purchase_totals : null;
    const quote = totals && isObj(totals.quote_amount) ? totals.quote_amount : null;
    const amountPaisa = num(quote?.amount) ?? null;
    return { state: mapTrackerState(state), amountPaisa, raw: res };
  },

  /**
   * Refund all or part of a captured payment. Safepay keeps its original fee and tax.
   * Verified against the official node-core SDK (Order/Cancel.ts) and the Refund docs:
   * POST /order/payments/v3/{tracker}/refund, body { currency, amount } in paisa.
   * Response tracker.state is TRACKER_REFUNDED or TRACKER_PARTIAL_REFUND on success.
   */
  async refund(input: RefundInput): Promise<RefundResult> {
    if (!input.amountPkr || input.amountPkr <= 0) throw new Error("Refund amount must be positive");
    const path = `/order/payments/v3/${encodeURIComponent(input.providerRef)}/refund`;
    const res = await call<{ data?: unknown; status?: unknown }>("POST", path, {
      currency: "PKR",
      amount: toPaisa(input.amountPkr),
    });
    const data = isObj(res?.data) ? res.data : {};
    const tracker = isObj(data.tracker) ? data.tracker : data;
    const state = str(tracker.state) ?? "";
    return {
      state: state === "TRACKER_REFUNDED" || state === "TRACKER_PARTIAL_REFUND" ? "succeeded" : "pending",
      providerRef: trackerToken(tracker) ?? input.providerRef,
      raw: res,
    };
  },
};
