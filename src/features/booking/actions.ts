"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/features/auth/queries";
import { notifyCreatorNewBooking } from "@/features/notifications/booking";
import { getProvider, isSafepayConfigured, siteUrl } from "@/lib/payments";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { confirmBookingPayment, type BookingPaymentOutcome } from "./checkout";
import { getBookingFees } from "./queries";
import { placeOrderSchema, type PlaceOrderInput } from "./schemas";

export type PlaceOrderResult =
  | { ok: true; paid: false; redirectUrl: string }
  | { ok: true; paid: true; id: string; refCode: string; total: number; status: string }
  | {
      ok: false;
      needsAuth?: boolean;
      error?: string;
      fieldErrors?: Record<string, string>;
    };

const TONE_LABELS: Record<string, string> = {
  heartfelt: "Heartfelt",
  funny: "Funny",
  hype: "Hype",
  calm: "Calm",
};

/**
 * Places an order and opens Safepay checkout for the full amount (video + HEYLO service
 * fee + Safepay fee and tax). All pricing and coupon checks happen inside
 * customer_start_booking() in Postgres; the booking is confirmed paid only when Safepay
 * confirms the payment (webhook or the return page).
 */
export async function placeOrderAction(input: PlaceOrderInput): Promise<PlaceOrderResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, needsAuth: true };

  const parsed = placeOrderSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "form");
      fieldErrors[key] ??= issue.message;
    }
    return { ok: false, error: "Please check the highlighted details.", fieldErrors };
  }
  const order = parsed.data;

  // The creator sees one brief. Extra preferences are appended so Studio and the order page
  // show them without new columns.
  const extras = [
    `Tone: ${TONE_LABELS[order.tone] ?? order.tone}`,
    order.avoid && `Please avoid: ${order.avoid}`,
    `Needed by: ${order.deliveryDate}`,
  ].filter(Boolean);
  const instructions = `${order.instructions}\n\n${extras.join("\n")}`;

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("customer_start_booking", {
    p_service_id: order.serviceId,
    p_recipient_name: order.recipientName,
    p_from_name: order.fromName || null,
    p_occasion: order.occasion,
    p_instructions: instructions,
    p_is_gift: order.isGift,
    // Sharing as a sample is no longer offered, so videos stay private.
    p_allow_share: false,
    p_coupon_code: order.couponCode || null,
  });

  if (error || !data) {
    console.error("placeOrderAction failed", error);
    return { ok: false, error: error?.message || "We couldn't place your order. Please try again." };
  }

  const booking = data as { id: string; ref_code: string; total_pkr: number; status: string };

  const revalidate = () => {
    revalidatePath("/account", "layout");
    revalidatePath("/studio");
    revalidatePath("/studio/requests");
    revalidatePath("/admin/bookings");
  };

  if (booking.status === "paid" || booking.total_pkr <= 0) {
    await notifyCreatorNewBooking(booking.id);
    revalidate();
    return { ok: true, paid: true, id: booking.id, refCode: booking.ref_code, total: booking.total_pkr, status: "paid" };
  }

  const fees = await getBookingFees();
  const admin = createAdminClient();

  // Test mode: confirm the order straight away without a real charge.
  if (fees.testPayments) {
    const tracker = `test-${booking.id}`;
    const { error: attachError } = await admin.rpc("booking_attach_tracker", {
      p_booking: booking.id,
      p_tracker: tracker,
    });
    if (!attachError) {
      const { error: confirmError } = await admin.rpc("booking_payment_succeeded", {
        p_tracker: tracker,
        p_amount_paisa: booking.total_pkr * 100,
        p_raw: { source: "test_mode" },
      });
      if (confirmError) {
        console.error("placeOrderAction: test confirm failed", confirmError);
      } else {
        await notifyCreatorNewBooking(booking.id);
      }
      revalidate();
      return { ok: true, paid: true, id: booking.id, refCode: booking.ref_code, total: booking.total_pkr, status: "paid" };
    }
    console.error("placeOrderAction: test attach failed", attachError);
  }

  if (!isSafepayConfigured()) {
    return { ok: false, error: "Online payments aren't set up yet. Please try again later." };
  }

  const origin = siteUrl();
  try {
    const session = await getProvider("safepay").createCheckout({
      bookingId: booking.id,
      chargedPkr: booking.total_pkr,
      returnUrl: `${origin}/account/payment/return?booking=${booking.id}`,
      cancelUrl: `${origin}/account/orders/${booking.id}?payment=cancelled`,
    });

    const { error: attachError } = await admin.rpc("booking_attach_tracker", {
      p_booking: booking.id,
      p_tracker: session.providerRef,
    });
    if (attachError) throw attachError;

    revalidate();
    return { ok: true, paid: false, redirectUrl: session.redirectUrl };
  } catch (err) {
    console.error("placeOrderAction: Safepay checkout failed", err);
    return { ok: false, error: "We couldn't reach the payment page. Please try again in a moment." };
  }
}

/** Polled by the payment return page while Safepay confirms the payment. */
export async function refreshBookingPaymentAction(bookingId: string): Promise<BookingPaymentOutcome> {
  const outcome = await confirmBookingPayment(bookingId);
  if (outcome.state === "paid") {
    revalidatePath("/account", "layout");
    revalidatePath("/studio/requests");
    revalidatePath("/admin/bookings");
  }
  return outcome;
}

export type CouponCheck = { ok: true; code: string; percentOff: number; label: string } | { ok: false; error: string };

/** Preview a creator coupon in the checkout summary. The RPC re-validates it at order time. */
export async function checkCouponAction(talentId: string, rawCode: string): Promise<CouponCheck> {
  const code = rawCode.trim().toUpperCase();
  if (!/^[A-Z0-9_-]{3,20}$/.test(code)) return { ok: false, error: "That code isn't valid." };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("talent_coupons")
    .select("code, discount_pct, max_uses, used_count")
    .eq("talent_id", talentId)
    .eq("code", code)
    .maybeSingle();

  if (error) console.error("checkCouponAction failed", error);
  if (!data) return { ok: false, error: "That code isn't valid for this creator." };
  if (data.max_uses != null && data.used_count >= data.max_uses) {
    return { ok: false, error: "That code has been fully used." };
  }
  return { ok: true, code: data.code, percentOff: data.discount_pct, label: `${data.discount_pct}% off` };
}
