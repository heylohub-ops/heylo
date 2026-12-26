import "server-only";
import { getCurrentUser } from "@/features/auth/queries";
import { notifyCreatorNewBooking } from "@/features/notifications/booking";
import { getProvider, isSafepayConfigured } from "@/lib/payments";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export type BookingPaymentOutcome = {
  state: "paid" | "failed" | "pending" | "not_found";
  bookingId?: string;
  totalPkr?: number;
  serviceFeePkr?: number;
  safepayFeePkr?: number;
};

type PaymentRow = { kind: string; provider: string; provider_ref: string | null; status: string };

/**
 * Re-check a signed-in customer's pending booking payment with Safepay and mark the booking
 * paid if it went through. The webhook normally gets there first; this covers a slow or
 * missing webhook so the customer is not left waiting. Safe to call repeatedly: the SQL
 * RPC is idempotent.
 */
export async function confirmBookingPayment(bookingId: string): Promise<BookingPaymentOutcome> {
  const user = await getCurrentUser();
  if (!user) return { state: "not_found" };

  const supabase = await createClient();
  const { data: booking } = await supabase
    .from("bookings")
    .select("id, status, total_pkr, customer_fee_pkr, safepay_fee_pkr")
    .eq("id", bookingId)
    .eq("customer_id", user.id)
    .maybeSingle();
  if (!booking) return { state: "not_found" };

  const base = {
    bookingId: booking.id as string,
    totalPkr: booking.total_pkr as number,
    serviceFeePkr: booking.customer_fee_pkr as number,
    safepayFeePkr: booking.safepay_fee_pkr as number,
  };

  const status = booking.status as string;
  if (status !== "pending_payment") {
    // paid/accepted/... = paid; closed before payment = failed.
    const paid = !["expired", "cancelled", "declined", "refunded"].includes(status);
    return { ...base, state: paid ? "paid" : "failed" };
  }

  const admin = createAdminClient();
  const { data: payments } = await admin
    .from("payments")
    .select("kind, provider, provider_ref, status")
    .eq("booking_id", bookingId)
    .eq("kind", "charge");
  const charge = ((payments ?? []) as PaymentRow[]).find(
    (p) => p.provider === "safepay" && p.provider_ref && p.status !== "succeeded" && p.status !== "failed",
  );
  if (!charge?.provider_ref) return { ...base, state: "pending" };

  let gatewayStatus;
  try {
    gatewayStatus = await getProvider("safepay").fetchStatus(charge.provider_ref);
  } catch (error) {
    console.error("confirmBookingPayment: status check failed", error);
    return { ...base, state: "pending" };
  }

  if (gatewayStatus.state === "succeeded") {
    const { data, error } = await admin.rpc("booking_payment_succeeded", {
      p_tracker: charge.provider_ref,
      p_amount_paisa: gatewayStatus.amountPaisa,
      p_raw: { source: "return_page", status: gatewayStatus.raw },
    });
    if (error) {
      console.error("confirmBookingPayment: confirm failed", error);
      return { ...base, state: "pending" };
    }
    const rpcResult = data as { booking_id?: string; already?: boolean } | null;
    if (!rpcResult?.already) {
      await notifyCreatorNewBooking(rpcResult?.booking_id || bookingId);
    }
    return { ...base, state: "paid" };
  }

  if (gatewayStatus.state === "failed") {
    await admin.rpc("booking_payment_failed", {
      p_tracker: charge.provider_ref,
      p_raw: { source: "return_page", status: gatewayStatus.raw },
    });
    return { ...base, state: "failed" };
  }

  return { ...base, state: "pending" };
}

export type RefundProcessResult = { ok: true; amountPkr: number } | { ok: false; error: string };

/**
 * Send the queued Safepay refund for a cancelled/declined/expired/refunded booking.
 * The refund row is created by the bookings_after_write trigger with the amount the customer
 * must get back: what they paid minus Safepay's fee and tax. Works with service-role or an
 * admin's session. Safe to call again after a failure.
 */
export async function processBookingRefund(bookingId: string): Promise<RefundProcessResult> {
  if (!isSafepayConfigured()) return { ok: false, error: "Safepay is not configured." };

  const admin = createAdminClient();
  const { data: refundRows, error: loadError } = await admin
    .from("payments")
    .select("id, amount_pkr, status, raw")
    .eq("booking_id", bookingId)
    .eq("kind", "refund")
    .eq("provider", "safepay")
    .order("created_at", { ascending: false })
    .limit(1);
  if (loadError) return { ok: false, error: loadError.message };

  const refund = refundRows?.[0] as
    | { id: string; amount_pkr: number; status: string; raw: Record<string, unknown> | null }
    | undefined;
  if (!refund) return { ok: false, error: "No Safepay refund is queued for this booking." };
  if (refund.status === "succeeded") return { ok: true, amountPkr: refund.amount_pkr };
  if (refund.status === "cancelled" || refund.status === "initiated") {
    return { ok: false, error: "This refund is not pending." };
  }

  const { data: charges } = await admin
    .from("payments")
    .select("provider_ref, amount_pkr")
    .eq("booking_id", bookingId)
    .eq("kind", "charge")
    .eq("provider", "safepay")
    .eq("status", "succeeded")
    .order("created_at", { ascending: true })
    .limit(1);
  const tracker = (charges?.[0] as { provider_ref: string | null } | undefined)?.provider_ref;
  if (!tracker) {
    const msg = "No succeeded Safepay charge found for this booking.";
    await admin.from("payments").update({ status: "failed", raw: { ...(refund.raw ?? {}), error: msg } }).eq("id", refund.id);
    return { ok: false, error: msg };
  }

  // Test-mode orders never reached Safepay, so there is nothing to refund there.
  if (tracker.startsWith("test-")) {
    const { error: saveError } = await admin
      .from("payments")
      .update({
        status: "succeeded",
        provider_ref: `refund:${tracker}`,
        raw: { ...(refund.raw ?? {}), note: "Test mode: no Safepay refund needed." },
      })
      .eq("id", refund.id);
    if (saveError) return { ok: false, error: `Refund saved, but updating it failed: ${saveError.message}` };
    return { ok: true, amountPkr: refund.amount_pkr };
  }

  try {
    // Safepay Refund API: POST /order/payments/v3/{tracker}/refund with the merchant secret
    // header and body { currency, amount } in paisa. Works for full and partial refunds.
    const result = await getProvider("safepay").refund({ providerRef: tracker, amountPkr: refund.amount_pkr });
    if (result.state !== "succeeded") {
      const msg = `Safepay refund status: ${result.state}`;
      await admin
        .from("payments")
        .update({ status: "failed", raw: { ...(refund.raw ?? {}), response: result.raw } })
        .eq("id", refund.id);
      return { ok: false, error: msg };
    }
    const { error: saveError } = await admin
      .from("payments")
      .update({
        status: "succeeded",
        provider_ref: `refund:${tracker}`,
        raw: { ...(refund.raw ?? {}), response: result.raw },
      })
      .eq("id", refund.id);
    if (saveError) return { ok: false, error: `Refund sent, but saving it failed: ${saveError.message}` };
    return { ok: true, amountPkr: refund.amount_pkr };
  } catch (error) {
    const msg = error instanceof Error ? error.message : "Safepay refund request failed.";
    console.error("processBookingRefund failed", { bookingId, error });
    await admin
      .from("payments")
      .update({ status: "failed", raw: { ...(refund.raw ?? {}), error: msg } })
      .eq("id", refund.id);
    return { ok: false, error: msg };
  }
}

