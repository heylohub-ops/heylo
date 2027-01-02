"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/features/auth/queries";
import { notifyOrderRequestPlaced } from "@/features/notifications/booking";
import { createClient } from "@/lib/supabase/server";
import { placeOrderSchema, type PlaceOrderInput } from "./schemas";

export type PlaceOrderResult =
  | { ok: true; id: string; refCode: string; total: number; status: "requested" }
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
 * Submits an unpaid order request to the creator. Payment is only requested once
 * the creator accepts the request from their Studio Requests tab.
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
    p_allow_share: false,
    p_coupon_code: order.couponCode || null,
  });

  if (error || !data) {
    console.error("placeOrderAction failed", error);
    return { ok: false, error: error?.message || "We couldn't send your request. Please try again." };
  }

  const booking = data as { id: string; ref_code: string; total_pkr: number; status: string };

  await notifyOrderRequestPlaced(booking.id);

  revalidatePath("/account", "layout");
  revalidatePath("/studio", "layout");
  revalidatePath("/studio/requests");
  revalidatePath("/admin/bookings");

  return {
    ok: true,
    id: booking.id,
    refCode: booking.ref_code,
    total: booking.total_pkr,
    status: "requested",
  };
}

export type CouponCheck = { ok: true; code: string; percentOff: number; label: string } | { ok: false; error: string };

/** Preview a creator coupon in the request summary. The RPC re-validates it at request time. */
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
  if (!data) return { ok: false, error: "That code wasn't found for this creator." };
  if (data.max_uses !== null && data.used_count >= data.max_uses) {
    return { ok: false, error: "That code has reached its limit." };
  }

  return { ok: true, code: data.code, percentOff: data.discount_pct, label: `${data.discount_pct}% off` };
}
