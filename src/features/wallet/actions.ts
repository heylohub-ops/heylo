"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/features/auth/queries";
import { safeNext } from "@/features/auth/redirect";
import { getProvider, isSafepayConfigured, siteUrl } from "@/lib/payments";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { confirmTopup, type TopupOutcome } from "./confirm";
import { topupSchema } from "./schemas";

export type StartTopupResult =
  | { ok: true; credited: true; creditPkr: number }
  | { ok: true; credited: false; redirectUrl: string }
  | { ok: false; needsAuth?: boolean; error: string };

/**
 * Start a wallet top-up. In test mode the wallet is credited at once. Otherwise this opens a
 * Safepay hosted checkout and returns its URL; the wallet is credited only after Safepay
 * confirms the payment (webhook or return page).
 *
 * `returnTo` is where the customer lands after paying, e.g. back on checkout to finish an order.
 */
export async function startTopupAction(creditPkr: number, returnTo?: string): Promise<StartTopupResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, needsAuth: true, error: "Please sign in to add money." };

  const parsed = topupSchema.safeParse({ creditPkr });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Enter a valid amount." };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("customer_start_topup", { p_credit_pkr: parsed.data.creditPkr });
  if (error || !data) {
    console.error("startTopupAction: customer_start_topup failed", error);
    return { ok: false, error: error?.message || "We couldn't start your top-up. Please try again." };
  }

  const topup = data as { id: string; credit_pkr: number; charged_pkr: number; status: string };
  if (topup.status === "succeeded") {
    revalidatePath("/account", "layout");
    return { ok: true, credited: true, creditPkr: topup.credit_pkr };
  }

  if (!isSafepayConfigured()) {
    return { ok: false, error: "Online payments aren't set up yet. Please try again later." };
  }

  const next = safeNext(returnTo, "/account/wallet");
  const origin = siteUrl();
  try {
    const session = await getProvider("safepay").createCheckout({
      topupId: topup.id,
      chargedPkr: topup.charged_pkr,
      returnUrl: `${origin}/account/wallet/topup/return?topup=${topup.id}&next=${encodeURIComponent(next)}`,
      cancelUrl: `${origin}${next}${next.includes("?") ? "&" : "?"}topup=cancelled`,
    });

    const { error: attachError } = await createAdminClient().rpc("topup_attach_tracker", {
      p_topup_id: topup.id,
      p_tracker: session.providerRef,
    });
    if (attachError) throw attachError;

    return { ok: true, credited: false, redirectUrl: session.redirectUrl };
  } catch (err) {
    console.error("startTopupAction: Safepay checkout failed", err);
    return { ok: false, error: "We couldn't reach the payment page. Please try again in a moment." };
  }
}

/** Polled by the return page while the payment is confirming. */
export async function refreshTopupAction(topupId: string): Promise<TopupOutcome> {
  const user = await getCurrentUser();
  if (!user) return { state: "not_found" };
  const outcome = await confirmTopup(topupId);
  if (outcome.state === "succeeded") revalidatePath("/account", "layout");
  return outcome;
}
