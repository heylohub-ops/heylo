"use server";

import { revalidatePath, updateTag } from "next/cache";
import { TALENTS_TAG } from "@/features/catalogue/queries";
import { requireUser } from "@/features/auth/queries";
import { toFieldErrors, type FormState } from "@/features/auth/schemas";
import { processBookingRefund } from "@/features/booking/checkout";
import { createClient } from "@/lib/supabase/server";
import { cancelOrderSchema, disputeOrderSchema, orderHelpSchema, reviewOrderSchema } from "./schemas";

const text = (formData: FormData, key: string) => String(formData.get(key) ?? "");

export async function completeOrderAction(bookingId: string): Promise<{ error?: string }> {
  await requireUser(`/account/orders/${bookingId}`);
  const supabase = await createClient();
  const { error } = await supabase.rpc("customer_complete_booking", { p_booking_id: bookingId });
  if (error) return { error: error.message || "Could not complete this order." };

  revalidatePath("/account", "layout");
  revalidatePath("/studio/earnings");
  revalidatePath("/admin/bookings");
  return {};
}

export async function disputeOrderAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const bookingId = text(formData, "bookingId");
  await requireUser(`/account/orders/${bookingId}`);

  const values = { reason: text(formData, "reason") };
  const parsed = disputeOrderSchema.safeParse({ bookingId, ...values });
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error), values };

  const supabase = await createClient();
  const { error } = await supabase.rpc("customer_dispute_booking", {
    p_booking_id: parsed.data.bookingId,
    p_reason: parsed.data.reason,
  });
  if (error) return { error: error.message || "Could not report this issue.", values };

  revalidatePath("/account", "layout");
  revalidatePath("/admin/bookings");
  revalidatePath("/admin/support");
  return { message: "Issue reported. Our team has paused completion and will review this order." };
}

export async function cancelOrderAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const bookingId = text(formData, "bookingId");
  await requireUser(`/account/orders/${bookingId}`);

  const values = { reason: text(formData, "reason") };
  const parsed = cancelOrderSchema.safeParse({ bookingId, ...values });
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error), values };

  const supabase = await createClient();
  const { error } = await supabase.rpc("customer_cancel_booking", {
    p_booking_id: parsed.data.bookingId,
    p_reason: parsed.data.reason || null,
  });
  if (error) return { error: error.message || "Could not cancel this order.", values };

  // A paid Safepay booking queues a refund on cancel (amount paid minus Safepay's fee and tax).
  // Send it now; if Safepay fails, the admin payouts page shows it for a retry.
  const refund = await processBookingRefund(parsed.data.bookingId);

  revalidatePath("/account", "layout");
  revalidatePath("/studio/requests");
  revalidatePath("/admin/bookings");
  revalidatePath("/admin/payouts");
  const nothingToRefund = !refund.ok && refund.error === "No Safepay refund is queued for this booking.";
  return {
    message: refund.ok
      ? `Order cancelled. ${refund.amountPkr ? `A refund of PKR ${refund.amountPkr.toLocaleString("en-PK")} (what you paid minus Safepay's fee and tax) is on its way to your account.` : "No payment was taken."}`
      : nothingToRefund
        ? "Order cancelled."
        : "Order cancelled. Your refund is queued and our team will send it through Safepay.",
  };
}

export async function submitOrderReviewAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const bookingId = text(formData, "bookingId");
  const user = await requireUser(`/account/orders/${bookingId}`);

  const values = {
    rating: text(formData, "rating"),
    body: text(formData, "body"),
  };
  const parsed = reviewOrderSchema.safeParse({ bookingId, ...values });
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error), values };

  const supabase = await createClient();
  const { data: booking, error: fetchErr } = await supabase
    .from("bookings")
    .select("id, customer_id, talent_id, status, talents(slug)")
    .eq("id", parsed.data.bookingId)
    .maybeSingle();

  if (fetchErr || !booking) return { error: "Order not found.", values };
  if (booking.customer_id !== user.id) return { error: "Only the person who placed this order can review it.", values };

  if (booking.status === "delivered") {
    const { error: completeErr } = await supabase.rpc("customer_complete_booking", {
      p_booking_id: parsed.data.bookingId,
    });
    if (completeErr) return { error: completeErr.message || "Could not finalize delivery before saving review.", values };
  } else if (booking.status !== "completed") {
    return { error: "You can leave a review once the creator delivers your video.", values };
  }

  const { data: existing } = await supabase
    .from("reviews")
    .select("id")
    .eq("booking_id", parsed.data.bookingId)
    .maybeSingle();

  const cleanBody = parsed.data.body || null;
  const writeResult = existing
    ? await supabase
        .from("reviews")
        .update({ rating: parsed.data.rating, body: cleanBody })
        .eq("id", existing.id)
        .eq("customer_id", user.id)
    : await supabase.from("reviews").insert({
        booking_id: parsed.data.bookingId,
        customer_id: user.id,
        talent_id: booking.talent_id as string,
        rating: parsed.data.rating,
        body: cleanBody,
      });

  if (writeResult.error) {
    console.error("submitOrderReviewAction failed", writeResult.error);
    return { error: writeResult.error.message || "Could not save your review.", values };
  }

  const slug = (booking.talents as unknown as { slug?: string } | null)?.slug;
  revalidatePath("/account", "layout");
  revalidatePath("/studio/reviews");
  if (slug) revalidatePath(`/t/${slug}`);
  updateTag(TALENTS_TAG);
  return { message: existing ? "Review updated." : "Thanks! Your review is live." };
}

export async function submitOrderHelpAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const bookingId = text(formData, "bookingId");
  const user = await requireUser(`/account/orders/${bookingId}`);

  const values = {
    subject: text(formData, "subject"),
    body: text(formData, "body"),
  };
  const parsed = orderHelpSchema.safeParse({ bookingId, ...values });
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error), values };

  const supabase = await createClient();
  const { error } = await supabase.from("support_tickets").insert({
    user_id: user.id,
    booking_id: parsed.data.bookingId,
    subject: parsed.data.subject,
    body: parsed.data.body,
    status: "open",
  });

  if (error) {
    console.error("submitOrderHelpAction failed", error);
    return { error: "Could not send support message. Please try again.", values };
  }

  revalidatePath("/account", "layout");
  revalidatePath("/admin/support");
  return { message: "Support ticket opened for this order." };
}
