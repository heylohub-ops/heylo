"use server";

import { revalidatePath, updateTag } from "next/cache";
import { TALENTS_TAG } from "@/features/catalogue/queries";
import { requireUser } from "@/features/auth/queries";
import { toFieldErrors, type FormState } from "@/features/auth/schemas";
import { notifyCustomerPaymentSubmitted } from "@/features/notifications/booking";
import { createClient } from "@/lib/supabase/server";
import { z } from "zod";
import {
  cancelOrderSchema,
  disputeOrderSchema,
  orderHelpSchema,
  reviewOrderSchema,
  submitPaymentProofSchema,
} from "./schemas";

const text = (formData: FormData, key: string) => String(formData.get(key) ?? "");

const PROOF_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};
const MAX_PROOF_BYTES = 10 * 1024 * 1024;
const METHOD_LABELS: Record<"jazzcash" | "easypaisa" | "card", string> = {
  jazzcash: "JazzCash",
  easypaisa: "Easypaisa",
  card: "Bank Card / Bank Transfer",
};

/** Step 1 of manual payment submission: issue a one-time signed URL into private `payment-proofs`. */
export async function preparePaymentProofUpload(
  bookingId: string,
  mimeType: string,
  sizeBytes: number,
): Promise<{ error: string } | { path: string; token: string }> {
  await requireUser(`/account/orders/${bookingId}`);
  if (!z.string().uuid().safeParse(bookingId).success) return { error: "Invalid order." };
  const ext = PROOF_TYPES[mimeType];
  if (!ext) return { error: "Upload a JPG, PNG, or WebP screenshot." };
  if (!(sizeBytes > 0) || sizeBytes > MAX_PROOF_BYTES) {
    return { error: "Screenshot must be 10 MB or smaller." };
  }

  const supabase = await createClient();
  const path = `${bookingId}/${crypto.randomUUID()}.${ext}`;
  const { data, error } = await supabase.storage.from("payment-proofs").createSignedUploadUrl(path);
  if (error || !data) {
    console.error("preparePaymentProofUpload failed", error);
    return { error: "Cannot upload screenshot right now. Please refresh and try again." };
  }
  return { path, token: data.token };
}

/** Step 2: verify transaction ID + uploaded screenshot and move order to `payment_under_review`. */
export async function submitPaymentProofAction(input: {
  bookingId: string;
  method: string;
  transactionId: string;
  proofPath: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  await requireUser(`/account/orders/${input.bookingId}`);

  const parsed = submitPaymentProofSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Check your payment details." };
  }

  const supabase = await createClient();
  const { data: exists } = await supabase.storage.from("payment-proofs").exists(parsed.data.proofPath);
  if (!exists) {
    return { ok: false, error: "Screenshot upload didn't finish. Please upload it again." };
  }

  const { error } = await supabase.rpc("customer_submit_payment_proof", {
    p_booking_id: parsed.data.bookingId,
    p_method: parsed.data.method,
    p_transaction_id: parsed.data.transactionId,
    p_proof_path: parsed.data.proofPath,
  });

  if (error) {
    console.error("submitPaymentProofAction failed", error);
    return { ok: false, error: error.message || "Could not submit payment proof." };
  }

  await notifyCustomerPaymentSubmitted(
    parsed.data.bookingId,
    METHOD_LABELS[parsed.data.method],
    parsed.data.transactionId,
  );

  revalidatePath("/account", "layout");
  revalidatePath(`/account/orders/${parsed.data.bookingId}`);
  revalidatePath("/studio/requests");
  revalidatePath("/admin/bookings");
  revalidatePath("/admin/payouts");
  return { ok: true };
}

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
  revalidatePath("/studio", "layout");
  revalidatePath("/admin/bookings");
  revalidatePath("/admin/support");
  return { message: "Issue reported. Our admin team will review the video against your requirements and decide." };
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

  revalidatePath("/account", "layout");
  revalidatePath("/studio", "layout");
  revalidatePath("/studio/requests");
  revalidatePath("/admin/bookings");
  return { message: "Request cancelled." };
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
