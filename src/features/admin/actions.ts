"use server";

import { revalidatePath, updateTag } from "next/cache";
import { TALENTS_TAG } from "@/features/catalogue/queries";
import { toFieldErrors, type FormState } from "@/features/auth/schemas";
import { processBookingRefund } from "@/features/booking/checkout";
import { adminRecommendationUpdateSchema } from "@/features/recommendations/schemas";
import type { BookingStatus } from "@/features/studio/queries";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "./queries";
import {
  bookingActionSchema,
  categorySchema,
  creatorControlsSchema,
  decisionSchema,
  payoutActionSchema,
  platformSettingsSchema,
  retryRefundSchema,
  ticketUpdateSchema,
} from "./schemas";

const text = (formData: FormData, key: string) => String(formData.get(key) ?? "");

const NEXT_STATE = {
  approve: { status: "approved", role: "talent", verified: true },
  reject: { status: "rejected", role: "customer", verified: false },
  suspend: { status: "suspended", role: "customer", verified: false },
} as const;

/** Approve, reject or suspend a creator. Also sets their profile role, which unlocks or locks Studio. */
export async function decideTalent(formData: FormData) {
  await requireAdmin(); // re-check here: server actions are public endpoints

  const parsed = decisionSchema.safeParse({
    talentId: formData.get("talentId"),
    decision: formData.get("decision"),
  });
  if (!parsed.success) return;

  const next = NEXT_STATE[parsed.data.decision];
  const supabase = await createClient();

  const { data: talent, error } = await supabase
    .from("talents")
    .update({ status: next.status, is_verified: next.verified })
    .eq("id", parsed.data.talentId)
    .select("user_id")
    .single();
  if (error || !talent) {
    console.error("decideTalent: talent update failed", error);
    return;
  }

  // Never downgrade another admin's role by rejecting their creator profile.
  const { error: roleError } = await supabase
    .from("profiles")
    .update({ role: next.role })
    .eq("id", talent.user_id)
    .neq("role", "admin");
  if (roleError) console.error("decideTalent: role update failed", roleError);

  revalidatePath("/admin", "layout");
  updateTag(TALENTS_TAG);
}

export async function updateCreatorControls(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin("/admin/creators");

  const parsed = creatorControlsSchema.safeParse({
    talentId: text(formData, "talentId"),
    isVerified: formData.get("isVerified") === "on",
    isFeatured: formData.get("isFeatured") === "on",
    acceptingRequests: formData.get("acceptingRequests") === "on",
    feePctOverride: text(formData, "feePctOverride"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid creator settings." };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("talents")
    .update({
      is_verified: parsed.data.isVerified,
      is_featured: parsed.data.isFeatured,
      accepting_requests: parsed.data.acceptingRequests,
      platform_fee_pct_override: parsed.data.feePctOverride,
    })
    .eq("id", parsed.data.talentId);

  if (error) {
    console.error("updateCreatorControls failed", error);
    return { error: "Could not save creator controls." };
  }

  revalidatePath("/admin", "layout");
  updateTag(TALENTS_TAG);
  revalidatePath("/studio", "layout");
  return { message: "Creator settings saved." };
}

export async function updateBookingStatus(_prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireAdmin("/admin/bookings");

  const parsed = bookingActionSchema.safeParse({
    bookingId: text(formData, "bookingId"),
    action: text(formData, "action"),
    note: text(formData, "note"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid booking action." };

  const { bookingId, action, note } = parsed.data;
  const supabase = await createClient();

  if (action === "note") {
    if (!note) return { error: "Enter a note first." };
    const { error } = await supabase.from("booking_events").insert({
      booking_id: bookingId,
      actor_id: admin.id,
      type: "note",
      is_internal: true,
      data: { note },
    });
    if (error) {
      console.error("updateBookingStatus note failed", error);
      return { error: "Could not save note." };
    }
    revalidatePath("/admin/bookings");
    return { message: "Internal note added." };
  }

  const { data: booking, error: fetchError } = await supabase
    .from("bookings")
    .select("id, ref_code, status, total_pkr")
    .eq("id", bookingId)
    .single();
  if (fetchError || !booking) return { error: "Booking not found." };

  const current = booking.status as BookingStatus;

  const logNoteIfAny = async () => {
    if (!note) return;
    await supabase.from("booking_events").insert({
      booking_id: bookingId,
      actor_id: admin.id,
      type: "note",
      is_internal: true,
      data: { note },
    });
  };

  if (action === "complete") {
    if (current !== "delivered" && current !== "disputed") {
      return { error: "Only delivered or disputed bookings can be marked completed." };
    }
    const { error } = await supabase.from("bookings").update({ status: "completed" }).eq("id", bookingId);
    if (error) return { error: error.message };
    await logNoteIfAny();
  } else if (action === "dispute") {
    if (current !== "delivered") return { error: "Only delivered bookings can be marked disputed." };
    const { error } = await supabase.from("bookings").update({ status: "disputed" }).eq("id", bookingId);
    if (error) return { error: error.message };
    await logNoteIfAny();
  } else if (action === "cancel") {
    if (!["pending_payment", "paid", "accepted", "in_progress"].includes(current)) {
      return { error: "This booking cannot be cancelled in its current state." };
    }
    const { error } = await supabase.from("bookings").update({ status: "cancelled" }).eq("id", bookingId);
    if (error) return { error: error.message };
    await logNoteIfAny();
    const refund = await processBookingRefund(bookingId);
    revalidatePath("/admin", "layout");
    revalidatePath("/studio", "layout");
    return {
      message: refund.ok
        ? `Booking ${booking.ref_code} cancelled. Safepay refund of PKR ${refund.amountPkr.toLocaleString("en-PK")} sent.`
        : `Booking ${booking.ref_code} cancelled. ${refund.error === "No Safepay refund is queued for this booking." ? "No paid Safepay charge to refund." : `Refund needs a retry: ${refund.error}`}`,
    };
  } else if (action === "refund") {
    // Open paid/accepted/in_progress bookings must pass through cancelled -> refunded per booking_transitions.
    if (["paid", "accepted", "in_progress"].includes(current)) {
      const { error: cancelErr } = await supabase.from("bookings").update({ status: "cancelled" }).eq("id", bookingId);
      if (cancelErr) return { error: cancelErr.message };
    } else if (!["declined", "expired", "cancelled", "disputed"].includes(current)) {
      return { error: "This booking cannot be refunded in its current state." };
    }
    const { error: refundErr } = await supabase.from("bookings").update({ status: "refunded" }).eq("id", bookingId);
    if (refundErr) return { error: refundErr.message };

    // Safepay refunds are queued by the bookings_after_write trigger (paid amount minus
    // Safepay's fee and tax). Only very old bookings with no charge row need a manual record.
    const { count: chargeCount } = await supabase
      .from("payments")
      .select("id", { count: "exact", head: true })
      .eq("booking_id", bookingId)
      .eq("kind", "charge");
    if (booking.total_pkr > 0 && !chargeCount) {
      await supabase.from("payments").insert({
        booking_id: bookingId,
        kind: "refund",
        provider: "manual",
        provider_ref: `admin-refund-${booking.ref_code}-${Date.now()}`,
        amount_pkr: booking.total_pkr,
        status: "succeeded",
        raw: { note: note || null, by: admin.id },
      });
    }
    await logNoteIfAny();
    const refund = await processBookingRefund(bookingId);
    revalidatePath("/admin", "layout");
    revalidatePath("/studio", "layout");
    return {
      message: refund.ok
        ? `Booking ${booking.ref_code} refunded through Safepay (PKR ${refund.amountPkr.toLocaleString("en-PK")}).`
        : `Booking ${booking.ref_code} updated. ${refund.error === "No Safepay refund is queued for this booking." ? "No paid Safepay charge to refund." : `Refund needs a retry: ${refund.error}`}`,
    };
  }

  revalidatePath("/admin", "layout");
  revalidatePath("/studio", "layout");
  return { message: `Booking ${booking.ref_code} updated.` };
}

/** Send (or retry) the Safepay refund queued for a closed booking. */
export async function retryRefund(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin("/admin/payouts");
  const parsed = retryRefundSchema.safeParse({ bookingId: text(formData, "bookingId") });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid booking." };

  const result = await processBookingRefund(parsed.data.bookingId);
  revalidatePath("/admin/payouts");
  revalidatePath("/admin/bookings");
  if (!result.ok) return { error: result.error };
  return { message: `Safepay refund of PKR ${result.amountPkr.toLocaleString("en-PK")} sent.` };
}

export async function processPayout(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin("/admin/payouts");

  const parsed = payoutActionSchema.safeParse({
    payoutId: text(formData, "payoutId"),
    action: text(formData, "action"),
    reference: text(formData, "reference"),
    notes: text(formData, "notes"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid payout update." };

  const { payoutId, action, reference, notes } = parsed.data;
  const supabase = await createClient();

  const { data: payout, error: loadErr } = await supabase
    .from("payouts")
    .select("id, talent_id, amount_pkr, status")
    .eq("id", payoutId)
    .single();
  if (loadErr || !payout) return { error: "Payout request not found." };

  if (payout.status !== "pending" && payout.status !== "processing") {
    return { error: "This payout has already been finalised." };
  }

  if (action === "processing") {
    if (payout.status !== "pending") return { error: "Already marked processing." };
    const { error } = await supabase
      .from("payouts")
      .update({ status: "processing", notes: notes || null })
      .eq("id", payoutId);
    if (error) return { error: "Could not update payout status." };
  } else if (action === "paid") {
    const { data: updated, error } = await supabase
      .from("payouts")
      .update({
        status: "paid",
        reference: reference || null,
        notes: notes || null,
        paid_at: new Date().toISOString(),
      })
      .eq("id", payoutId)
      .in("status", ["pending", "processing"])
      .select("id")
      .single();
    if (error || !updated) return { error: "Could not mark payout as paid." };

    const { error: ledgerErr } = await supabase.from("ledger_entries").insert({
      talent_id: payout.talent_id,
      payout_id: payout.id,
      entry_type: "payout",
      amount_pkr: -payout.amount_pkr,
      description: reference ? `Payout ${reference}` : "Payout settled",
    });
    if (ledgerErr) {
      console.error("processPayout: ledger insert failed", ledgerErr);
      return { error: "Payout marked paid, but ledger entry failed. Check logs." };
    }
  } else {
    const { error } = await supabase
      .from("payouts")
      .update({ status: action, notes: notes || null })
      .eq("id", payoutId);
    if (error) return { error: "Could not update payout." };
  }

  revalidatePath("/admin", "layout");
  revalidatePath("/studio/earnings");
  return { message: `Payout marked ${action}.` };
}

export async function updateSupportTicket(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin("/admin/support");

  const parsed = ticketUpdateSchema.safeParse({
    ticketId: text(formData, "ticketId"),
    status: text(formData, "status"),
    priority: text(formData, "priority"),
  });
  if (!parsed.success) return { error: "Invalid ticket update." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("support_tickets")
    .update({ status: parsed.data.status, priority: parsed.data.priority })
    .eq("id", parsed.data.ticketId);
  if (error) {
    console.error("updateSupportTicket failed", error);
    return { error: "Could not update ticket." };
  }

  revalidatePath("/admin", "layout");
  return { message: "Ticket updated." };
}

export async function saveCategory(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin("/admin/categories");

  const values = {
    id: text(formData, "id"),
    name: text(formData, "name"),
    slug: text(formData, "slug"),
    description: text(formData, "description"),
    icon: text(formData, "icon"),
    sortOrder: text(formData, "sortOrder"),
  };
  const parsed = categorySchema.safeParse({ ...values, active: formData.get("active") === "on" });
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error), values };

  const row = {
    name: parsed.data.name,
    slug: parsed.data.slug,
    description: parsed.data.description || null,
    icon: parsed.data.icon || null,
    sort_order: parsed.data.sortOrder,
    active: parsed.data.active,
  };

  const supabase = await createClient();
  const { error } = parsed.data.id
    ? await supabase.from("categories").update(row).eq("id", parsed.data.id)
    : await supabase.from("categories").insert(row);

  if (error) {
    if (error.code === "23505") return { fieldErrors: { slug: "A category with this slug already exists" }, values };
    console.error("saveCategory failed", error);
    return { error: "Could not save category.", values };
  }

  revalidatePath("/admin/categories");
  revalidatePath("/", "layout");
  updateTag("categories");
  return { message: parsed.data.id ? "Category updated." : "Category created." };
}

export async function toggleCategoryActive(formData: FormData) {
  await requireAdmin("/admin/categories");
  const id = text(formData, "id");
  const nextActive = text(formData, "active") === "true";
  if (!id) return;

  const supabase = await createClient();
  await supabase.from("categories").update({ active: nextActive }).eq("id", id);
  revalidatePath("/admin/categories");
  revalidatePath("/", "layout");
  updateTag("categories");
}

export async function updatePlatformSettings(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin("/admin/settings");

  const values = {
    platformFeePct: text(formData, "platformFeePct"),
    autoCompleteHours: text(formData, "autoCompleteHours"),
    disputeWindowHours: text(formData, "disputeWindowHours"),
    serviceFeePct: text(formData, "serviceFeePct"),
    safepayFeePct: text(formData, "safepayFeePct"),
    safepayFeeFixedPkr: text(formData, "safepayFeeFixedPkr"),
    safepayFeeTaxPct: text(formData, "safepayFeeTaxPct"),
  };
  const testPaymentsEnabled = formData.get("testPaymentsEnabled") === "on";
  const parsed = platformSettingsSchema.safeParse(values);
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error), values };

  const supabase = await createClient();
  const { error } = await supabase.from("platform_settings").upsert(
    {
      id: true,
      platform_fee_pct: parsed.data.platformFeePct,
      auto_complete_hours: parsed.data.autoCompleteHours,
      dispute_window_hours: parsed.data.disputeWindowHours,
      test_payments_enabled: testPaymentsEnabled,
      service_fee_pct: parsed.data.serviceFeePct,
      safepay_fee_pct: parsed.data.safepayFeePct,
      safepay_fee_fixed_pkr: parsed.data.safepayFeeFixedPkr,
      safepay_fee_tax_pct: parsed.data.safepayFeeTaxPct,
    },
    { onConflict: "id" },
  );

  if (error) {
    console.error("updatePlatformSettings failed", error);
    return { error: "Could not save settings.", values };
  }

  revalidatePath("/admin/settings");
  revalidatePath("/studio/services");
  revalidatePath("/account", "layout");
  updateTag("platform-settings");
  return { message: "Platform settings saved." };
}

export async function updateRecommendationStatus(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin("/admin/recommendations");

  const parsed = adminRecommendationUpdateSchema.safeParse({
    recommendationId: text(formData, "recommendationId"),
    status: text(formData, "status"),
    adminNotes: text(formData, "adminNotes"),
  });
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error) };

  const supabase = await createClient();
  const { error } = await supabase
    .from("creator_recommendations")
    .update({
      status: parsed.data.status,
      admin_notes: parsed.data.adminNotes || null,
    })
    .eq("id", parsed.data.recommendationId);

  if (error) {
    console.error("updateRecommendationStatus failed", error);
    return { error: "Could not update recommendation." };
  }

  revalidatePath("/admin/recommendations");
  return { message: "Saved." };
}
