import "server-only";
import { safepayProvider } from "./providers/safepay";
import type { PaymentProvider } from "./types";

export { isSafepayConfigured } from "./providers/safepay";
export * from "./types";

const PROVIDERS: Record<string, PaymentProvider> = {
  [safepayProvider.id]: safepayProvider,
};

/** The gateway used for wallet top-ups. Only Safepay today; add others to PROVIDERS. */
export function getProvider(id = "safepay"): PaymentProvider {
  const provider = PROVIDERS[id];
  if (!provider) throw new Error(`Unknown payment provider: ${id}`);
  return provider;
}

/** Absolute origin for gateway redirect URLs. */
export function siteUrl(): string {
  const raw = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  return raw.replace(/\/+$/, "");
}
