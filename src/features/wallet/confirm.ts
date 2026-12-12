import "server-only";
import { getProvider } from "@/lib/payments";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export type TopupOutcome = {
  state: "succeeded" | "failed" | "pending" | "not_found";
  creditPkr?: number;
};

/**
 * Re-check one of the signed-in customer's top-ups with the gateway and credit it if paid.
 * The webhook normally gets there first; this covers a slow or missing webhook so the
 * customer isn't left waiting. Safe to call repeatedly: crediting is idempotent in SQL.
 *
 * The tracker always comes from our own row (read under the customer's RLS), never from
 * the URL, so a customer can't point us at someone else's payment.
 */
export async function confirmTopup(topupId: string): Promise<TopupOutcome> {
  const supabase = await createClient();
  const { data: topup } = await supabase
    .from("wallet_topups")
    .select("id, tracker, status, provider, credit_pkr")
    .eq("id", topupId)
    .maybeSingle();
  if (!topup) return { state: "not_found" };

  const creditPkr = Number(topup.credit_pkr);
  if (topup.status === "succeeded") return { state: "succeeded", creditPkr };
  if (!topup.tracker || topup.provider === "test") return { state: "pending", creditPkr };

  let status;
  try {
    status = await getProvider(topup.provider as string).fetchStatus(topup.tracker as string);
  } catch (error) {
    console.error("confirmTopup: status check failed", error);
    return { state: topup.status === "failed" ? "failed" : "pending", creditPkr };
  }

  const admin = createAdminClient();
  if (status.state === "succeeded") {
    const { error } = await admin.rpc("wallet_credit_topup", {
      p_tracker: topup.tracker,
      p_amount_paisa: status.amountPaisa,
      p_raw: { source: "return_page", status: status.raw },
    });
    if (error) {
      console.error("confirmTopup: credit failed", error);
      return { state: "pending", creditPkr };
    }
    return { state: "succeeded", creditPkr };
  }

  if (status.state === "failed") {
    await admin.rpc("wallet_fail_topup", { p_tracker: topup.tracker, p_raw: { source: "return_page", status: status.raw } });
    return { state: "failed", creditPkr };
  }

  return { state: topup.status === "failed" ? "failed" : "pending", creditPkr };
}
