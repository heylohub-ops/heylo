"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/features/auth/queries";
import { createClient } from "@/lib/supabase/server";
import { placeOrderSchema, type PlaceOrderInput } from "./schemas";

export type PlaceOrderResult =
  | { ok: true; id: string; refCode: string; total: number; status: string }
  | { ok: false; needsAuth?: boolean; error?: string; fieldErrors?: Record<string, string> };

const TONE_LABELS: Record<string, string> = {
  heartfelt: "Heartfelt",
  funny: "Funny",
  hype: "Hype",
  calm: "Calm",
};

/**
 * Places an order with a real creator. All pricing, coupon checks and the paid/pending decision
 * happen inside customer_create_booking() in Postgres; this action only validates the brief.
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
    order.pronunciation && `Pronunciation: ${order.pronunciation}`,
    order.avoid && `Please avoid: ${order.avoid}`,
    `Needed by: ${order.deliveryDate}`,
  ].filter(Boolean);
  const instructions = `${order.instructions}\n\n${extras.join("\n")}`;

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("customer_create_booking", {
    p_service_id: order.serviceId,
    p_recipient_name: order.recipientName,
    p_from_name: order.fromName || null,
    p_occasion: order.occasion,
    p_instructions: instructions,
    p_is_gift: order.isGift,
    p_allow_share: order.allowShare,
    p_coupon_code: order.couponCode || null,
  });

  if (error || !data) {
    console.error("placeOrderAction failed", error);
    return { ok: false, error: error?.message || "We couldn't place your order. Please try again." };
  }

  const result = data as { id: string; ref_code: string; total_pkr: number; status: string };

  revalidatePath("/orders");
  revalidatePath("/studio");
  revalidatePath("/studio/requests");
  revalidatePath("/admin/bookings");

  return { ok: true, id: result.id, refCode: result.ref_code, total: result.total_pkr, status: result.status };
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
