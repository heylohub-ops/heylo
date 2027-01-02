"use server";

import { revalidatePath, updateTag } from "next/cache";
import { TALENTS_TAG } from "@/features/catalogue/queries";
import { toFieldErrors, type FormState } from "@/features/auth/schemas";
import { notifyPaymentReviewResult } from "@/features/notifications/booking";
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
  reviewPaymentSchema,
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
    if (!["requested", "pending_payment", "payment_under_review", "paid", "accepted", "in_progress"].includes(current)) {
      return { error: "This booking cannot be cancelled in its current state." };
    }
    const { error } = await supabase.from("bookings").update({ status: "cancelled" }).eq("id", bookingId);
    if (error) return { error: error.message };
    await logNoteIfAny();
    revalidatePath("/admin", "layout");
    revalidatePath("/studio", "layout");
    revalidatePath("/account", "layout");
    return { message: `Booking ${booking.ref_code} cancelled.` };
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

    const { count: refundCount } = await supabase
      .from("payments")
      .select("id", { count: "exact", head: true })
      .eq("booking_id", bookingId)
      .eq("kind", "refund");
    if (booking.total_pkr > 0 && !refundCount) {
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
    revalidatePath("/admin", "layout");
    revalidatePath("/studio", "layout");
    revalidatePath("/account", "layout");
    return { message: `Booking ${booking.ref_code} marked refunded (PKR ${booking.total_pkr.toLocaleString("en-PK")}).` };
  }

  revalidatePath("/admin", "layout");
  revalidatePath("/studio", "layout");
  revalidatePath("/account", "layout");
  return { message: `Booking ${booking.ref_code} updated.` };
}

/** Admin approves or rejects a customer's uploaded payment screenshot and transaction ID. */
export async function reviewPaymentProof(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin("/admin/bookings");

  const parsed = reviewPaymentSchema.safeParse({
    bookingId: text(formData, "bookingId"),
    decision: text(formData, "decision"),
    reason: text(formData, "reason"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid payment review." };

  const approve = parsed.data.decision === "approve";
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_review_payment", {
    p_booking_id: parsed.data.bookingId,
    p_approve: approve,
    p_reason: parsed.data.reason || null,
  });

  if (error) {
    console.error("reviewPaymentProof failed", error);
    return { error: error.message || "Could not update payment status." };
  }

  await notifyPaymentReviewResult(parsed.data.bookingId, approve, parsed.data.reason || null);

  revalidatePath("/admin", "layout");
  revalidatePath("/studio", "layout");
  revalidatePath("/studio/requests");
  revalidatePath("/studio/deliveries");
  revalidatePath("/account", "layout");
  revalidatePath(`/account/orders/${parsed.data.bookingId}`);
  return {
    message: approve
      ? "Payment approved! Customer and creator have been notified by email."
      : "Payment proof rejected. The customer has been asked to resubmit.",
  };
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
    jazzcashAccountTitle: text(formData, "jazzcashAccountTitle"),
    jazzcashAccountNumber: text(formData, "jazzcashAccountNumber"),
    easypaisaAccountTitle: text(formData, "easypaisaAccountTitle"),
    easypaisaAccountNumber: text(formData, "easypaisaAccountNumber"),
    bankName: text(formData, "bankName"),
    bankAccountTitle: text(formData, "bankAccountTitle"),
    bankAccountNumber: text(formData, "bankAccountNumber"),
    bankIban: text(formData, "bankIban"),
    manualPaymentNote: text(formData, "manualPaymentNote"),
  };
  const parsed = platformSettingsSchema.safeParse(values);
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error), values };

  const supabase = await createClient();
  const { error } = await supabase.from("platform_settings").upsert(
    {
      id: true,
      platform_fee_pct: parsed.data.platformFeePct,
      auto_complete_hours: parsed.data.autoCompleteHours,
      dispute_window_hours: parsed.data.disputeWindowHours,
      service_fee_pct: parsed.data.serviceFeePct,
      safepay_fee_pct: 0,
      safepay_fee_fixed_pkr: 0,
      safepay_fee_tax_pct: 0,
      test_payments_enabled: false,
      jazzcash_account_title: parsed.data.jazzcashAccountTitle,
      jazzcash_account_number: parsed.data.jazzcashAccountNumber,
      easypaisa_account_title: parsed.data.easypaisaAccountTitle,
      easypaisa_account_number: parsed.data.easypaisaAccountNumber,
      bank_name: parsed.data.bankName,
      bank_account_title: parsed.data.bankAccountTitle,
      bank_account_number: parsed.data.bankAccountNumber,
      bank_iban: parsed.data.bankIban,
      manual_payment_note: parsed.data.manualPaymentNote,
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
