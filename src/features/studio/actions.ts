"use server";

import { revalidatePath, updateTag } from "next/cache";
import { TALENTS_TAG } from "@/features/catalogue/queries";
import { toFieldErrors, type FormState } from "@/features/auth/schemas";
import { notifyCustomerRequestDecision } from "@/features/notifications/booking";
import { createClient } from "@/lib/supabase/server";
import { z } from "zod";
import { IMAGE_TYPES, MAX_IMAGE_BYTES, MAX_SAMPLES, MAX_SAMPLE_BYTES, MAX_VIDEO_BYTES, SAMPLE_TYPES, VIDEO_TYPES, couponSchema, payoutAccountSchema, payoutRequestSchema, profileSchema, replySchema, respondSchema, serviceSchema, ticketSchema } from "./schemas";
import { buildChecklist, getMyServices, requireTalent, type StudioCoupon } from "./queries";
import { isPreviewTalentId } from "./preview";

const text = (formData: FormData, key: string) => String(formData.get(key) ?? "");

function blockPreview(talentId: string) {
  if (isPreviewTalentId(talentId)) throw new Error("Preview mode: this action is disabled.");
}

/** Uploads to the public `avatars` bucket under <user id>/, which is what its RLS policy allows. */
async function uploadImage(userId: string, kind: "avatar" | "cover", file: File): Promise<{ path?: string; error?: string }> {
  const ext = IMAGE_TYPES[file.type as keyof typeof IMAGE_TYPES];
  if (!ext) return { error: "Use a JPG, PNG or WebP image." };
  if (file.size > MAX_IMAGE_BYTES) return { error: "Image must be 5 MB or smaller." };

  const supabase = await createClient();
  const path = `${userId}/${kind}-${Date.now()}.${ext}`;
  const { error } = await supabase.storage.from("avatars").upload(path, file, { contentType: file.type, cacheControl: "31536000" });
  if (error) {
    console.error(`uploadImage(${kind}) failed`, error);
    return { error: "We couldn't upload that image. Please try again." };
  }
  return { path };
}

/** Counts one social post shared from the Promote studio for admin metrics. */
export async function recordPostShare(): Promise<{ ok: boolean }> {
  try {
    const talent = await requireTalent("/studio/promote");
    if (isPreviewTalentId(talent.id)) return { ok: true };
    const supabase = await createClient();
    const { error } = await supabase.rpc("record_talent_post_share");
    if (error) {
      console.error("recordPostShare failed", error);
      return { ok: false };
    }
    return { ok: true };
  } catch {
    return { ok: false };
  }
}

export async function updateProfile(_prev: FormState, formData: FormData): Promise<FormState> {
  const talent = await requireTalent("/studio/profile");
  blockPreview(talent.id);
  blockPreview(talent.id); // server actions are public endpoints: re-check
  blockPreview(talent.id);

  const values = {
    displayName: text(formData, "displayName"),
    headline: text(formData, "headline"),
    bio: text(formData, "bio"),
    categoryId: text(formData, "categoryId"),
    socialUrl: text(formData, "socialUrl"),
    instagram: text(formData, "instagram"),
    youtube: text(formData, "youtube"),
    tiktok: text(formData, "tiktok"),
  };
  const extraRaw = formData.getAll("extraCategoryIds").map(String);
  const parsed = profileSchema.safeParse({ ...values, extraCategoryIds: extraRaw });
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error), values };
  const { displayName, headline, bio, categoryId, socialUrl, instagram, youtube, tiktok } = parsed.data;
  const extraCategoryIds = [...new Set(parsed.data.extraCategoryIds)].filter((id) => id !== categoryId);

  const supabase = await createClient();
  const wanted = [categoryId, ...extraCategoryIds];
  const { data: validCategories } = await supabase.from("categories").select("id").in("id", wanted).eq("active", true);
  if ((validCategories ?? []).length !== wanted.length) return { fieldErrors: { categoryId: "Pick a valid category" }, values };

  const { data: existingTalent } = await supabase.from("talents").select("social_links").eq("id", talent.id).maybeSingle();
  const existingCoupons = (existingTalent?.social_links as { coupons?: unknown } | null)?.coupons;

  const update: Record<string, unknown> = {
    display_name: displayName,
    headline: headline || null,
    bio: bio || null,
    social_links: {
      ...Object.fromEntries(Object.entries({ primary: socialUrl, instagram, youtube, tiktok }).filter(([, v]) => v)),
      ...(Array.isArray(existingCoupons) ? { coupons: existingCoupons } : {}),
    },
  };

  const oldPaths: string[] = [];
  for (const kind of ["avatar", "cover"] as const) {
    const file = formData.get(kind);
    if (!(file instanceof File) || file.size === 0) continue;
    const result = await uploadImage(talent.userId, kind, file);
    if (result.error) return { fieldErrors: { [kind]: result.error }, values };
    update[kind === "avatar" ? "avatar_path" : "cover_path"] = result.path;
    const old = kind === "avatar" ? talent.avatarPath : talent.coverPath;
    if (old) oldPaths.push(old);
  }

  const { error } = await supabase.from("talents").update(update).eq("id", talent.id);
  if (error) {
    console.error("updateProfile failed", error);
    return { error: "We couldn't save your profile. Please try again.", values };
  }

  // Sync categories: one primary (unique index), plus up to 3 extras.
  await supabase.from("talent_categories").update({ is_primary: false }).eq("talent_id", talent.id).eq("is_primary", true);
  await supabase.from("talent_categories").delete().eq("talent_id", talent.id).not("category_id", "in", `(${wanted.join(",")})`);
  const { error: catError } = await supabase
    .from("talent_categories")
    .upsert(wanted.map((id) => ({ talent_id: talent.id, category_id: id, is_primary: id === categoryId })), { onConflict: "talent_id,category_id" });
  if (catError) console.error("updateProfile: category sync failed", catError);

  if (oldPaths.length) await supabase.storage.from("avatars").remove(oldPaths); // best effort

  revalidatePath("/studio", "layout");
  updateTag(TALENTS_TAG);
  return { message: "Profile saved." };
}

/** Saves one of the two fixed services: standard (hours) or urgent (minutes). */
export async function saveService(_prev: FormState, formData: FormData): Promise<FormState> {
  const talent = await requireTalent("/studio/services");
  blockPreview(talent.id);

  const values = {
    urgent: text(formData, "urgent"),
    price: text(formData, "price"),
    deliveryValue: text(formData, "deliveryValue"),
    dailyLimit: text(formData, "dailyLimit"),
  };
  const parsed = serviceSchema.safeParse({ ...values, active: formData.get("active") === "on" });
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error), values };
  const { urgent, price, deliveryValue, dailyLimit, active } = parsed.data;

  if (urgent && deliveryValue > 60) {
    return { fieldErrors: { deliveryValue: "Urgent delivery must be 60 minutes or less" }, values };
  }

  const row = {
    title: urgent ? "Urgent video message" : "Personal video message",
    price_pkr: price,
    is_urgent: urgent,
    delivery_hours: urgent ? null : deliveryValue,
    delivery_minutes: urgent ? deliveryValue : null,
    daily_limit: dailyLimit,
    active,
    sort_order: urgent ? 1 : 0,
  };

  const supabase = await createClient();
  const existing = (await getMyServices(talent.id))[urgent ? "urgent" : "standard"];
  let { error } = existing
    ? await supabase.from("services").update(row).eq("id", existing.id).eq("talent_id", talent.id)
    : await supabase.from("services").insert({ ...row, talent_id: talent.id, kind: "video" });
  // A concurrent save may have created this service first; update it instead.
  if (error?.code === "23505") {
    const current = (await getMyServices(talent.id))[urgent ? "urgent" : "standard"];
    if (current) {
      ({ error } = await supabase.from("services").update(row).eq("id", current.id).eq("talent_id", talent.id));
    }
  }
  if (error) {
    console.error("saveService failed", error);
    return { error: "We couldn't save that. Please try again.", values };
  }

  revalidatePath("/studio", "layout");
  updateTag(TALENTS_TAG);
  return { message: urgent ? "Urgent service saved." : "Standard service saved." };
}

/** Availability switch on the overview. Turning it on needs a complete profile. */
export async function setAvailability(_prev: FormState, formData: FormData): Promise<FormState> {
  const talent = await requireTalent();
  blockPreview(talent.id);
  const accepting = formData.get("accepting") === "true";

  if (accepting) {
    const services = await getMyServices(talent.id);
    const hasActive = Boolean(services.standard?.active || services.urgent?.active);
    const missing = buildChecklist(talent, hasActive).filter((item) => !item.done);
    if (missing.length) return { error: `Finish your profile first: ${missing.map((m) => m.label.toLowerCase()).join(", ")}.` };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("talents")
    .update({ accepting_requests: accepting, away_until: null })
    .eq("id", talent.id);
  if (error) {
    console.error("setAvailability failed", error);
    return { error: "We couldn't update that. Please try again." };
  }

  revalidatePath("/studio", "layout");
  updateTag(TALENTS_TAG);
  return { message: accepting ? "Status set to Active." : "Status set to Offline." };
}

// ---------------------------------------------------------------------------
// Requests & deliveries. Writes go through SECURITY DEFINER functions (see the
// 20261202000000 migration) that check ownership and state in SQL.
// ---------------------------------------------------------------------------

/** Postgres errors raised by those functions carry a user-safe message. */
function friendlyRpcError(error: { code?: string; message: string }) {
  if (["P0002", "23514", "22023", "42501"].includes(error.code ?? "")) return error.message;
  return "Something went wrong. Please try again.";
}

export async function respondToBooking(_prev: FormState, formData: FormData): Promise<FormState> {
  const talentReq = await requireTalent("/studio/requests");
  blockPreview(talentReq.id);

  const parsed = respondSchema.safeParse({
    bookingId: text(formData, "bookingId"),
    decision: text(formData, "decision"),
    reason: text(formData, "reason"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid request." };

  const supabase = await createClient();
  const accepted = parsed.data.decision === "accept";
  const { error } = await supabase.rpc("talent_respond_to_booking", {
    p_booking_id: parsed.data.bookingId,
    p_accept: accepted,
    p_reason: parsed.data.reason || null,
  });
  if (error) {
    console.error("respondToBooking failed", error);
    return { error: friendlyRpcError(error) };
  }

  await notifyCustomerRequestDecision(parsed.data.bookingId, accepted, parsed.data.reason);

  revalidatePath("/studio", "layout");
  revalidatePath("/account", "layout");
  revalidatePath(`/account/orders/${parsed.data.bookingId}`);
  revalidatePath("/admin/bookings");
  return {
    message: accepted
      ? "Request accepted! The customer has been notified to complete payment."
      : "Request rejected. The customer has been notified.",
  };
}

/** Marks one or all unread in-app notifications for the signed-in talent as read. */
export async function markStudioNotificationsRead(notificationId?: string): Promise<void> {
  const talent = await requireTalent("/studio");
  if (isPreviewTalentId(talent.id)) return;
  const supabase = await createClient();
  const now = new Date().toISOString();
  const query = supabase
    .from("notifications")
    .update({ read_at: now })
    .eq("user_id", talent.userId)
    .is("read_at", null);
  if (notificationId) {
    await query.eq("id", notificationId);
  } else {
    await query;
  }
  revalidatePath("/studio", "layout");
}

type PrepareResult = { error: string } | { path: string; token: string };

/** Step 1 of a delivery: validate, then hand the browser a one-time token to upload straight to storage. */
export async function prepareDelivery(bookingId: string, mimeType: string, sizeBytes: number): Promise<PrepareResult> {
  const talent = await requireTalent("/studio/deliveries");
  blockPreview(talent.id);
  if (!z.string().uuid().safeParse(bookingId).success) return { error: "Invalid request." };
  const ext = VIDEO_TYPES[mimeType as keyof typeof VIDEO_TYPES];
  if (!ext) return { error: "Use an MP4, MOV or WebM video." };
  if (!(sizeBytes > 0) || sizeBytes > MAX_VIDEO_BYTES) return { error: "Video must be 500 MB or smaller." };

  const supabase = await createClient();
  const path = `${bookingId}/${crypto.randomUUID()}.${ext}`;
  // The storage policy only allows this for the creator's own bookings that are waiting for a video.
  const { data, error } = await supabase.storage.from("deliveries").createSignedUploadUrl(path);
  if (error || !data) {
    console.error("prepareDelivery failed", error);
    return { error: "You can't upload a video for this request right now." };
  }
  return { path, token: data.token };
}

/** Step 2: after the browser finished uploading, confirm the file exists and mark the booking delivered. */
export async function completeDelivery(bookingId: string, path: string, mimeType: string, sizeBytes: number): Promise<FormState> {
  await requireTalent("/studio/deliveries");
  if (!z.string().uuid().safeParse(bookingId).success || !path.startsWith(`${bookingId}/`)) return { error: "Invalid request." };

  const supabase = await createClient();
  const { data: exists } = await supabase.storage.from("deliveries").exists(path);
  if (!exists) return { error: "The upload didn't finish. Please try again." };

  const { error } = await supabase.rpc("talent_deliver_booking", {
    p_booking_id: bookingId,
    p_storage_path: path,
    p_mime_type: mimeType,
    p_size_bytes: sizeBytes,
  });
  if (error) {
    console.error("completeDelivery failed", error);
    return { error: friendlyRpcError(error) };
  }

  revalidatePath("/studio", "layout");
  return { message: "Delivered! The fan can now watch it." };
}

// ---------------------------------------------------------------------------
// Earnings & payouts
// ---------------------------------------------------------------------------

export async function savePayoutAccount(_prev: FormState, formData: FormData): Promise<FormState> {
  const talent = await requireTalent("/studio/earnings");
  blockPreview(talent.id);

  const values = {
    method: text(formData, "method"),
    accountTitle: text(formData, "accountTitle"),
    accountNumber: text(formData, "accountNumber"),
    bankName: text(formData, "bankName"),
  };
  const parsed = payoutAccountSchema.safeParse(values);
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error), values };

  const supabase = await createClient();
  let { error } = await supabase.from("payout_accounts").upsert(
    {
      talent_id: talent.id,
      method: parsed.data.method,
      account_title: parsed.data.accountTitle,
      account_number: parsed.data.accountNumber,
      bank_name: parsed.data.method === "bank_transfer" ? parsed.data.bankName : null,
    },
    { onConflict: "talent_id" },
  );
  // Fallback if the database enum/check constraint hasn't been migrated for nayapay yet.
  if (error && parsed.data.method === "nayapay" && (error.code === "22P02" || error.code === "23514")) {
    const fallback = await supabase.from("payout_accounts").upsert(
      {
        talent_id: talent.id,
        method: "raast",
        account_title: parsed.data.accountTitle,
        account_number: parsed.data.accountNumber,
        bank_name: "NayaPay",
      },
      { onConflict: "talent_id" },
    );
    error = fallback.error;
  }
  if (error) {
    console.error("savePayoutAccount failed", error);
    return { error: "We couldn't save your payout details. Please try again.", values };
  }

  revalidatePath("/studio/earnings");
  return { message: "Payout details saved." };
}

export async function requestPayout(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireTalent("/studio/earnings");

  const values = { amount: text(formData, "amount") };
  const parsed = payoutRequestSchema.safeParse(values);
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error), values };

  const supabase = await createClient();
  const { error } = await supabase.rpc("talent_request_payout", { p_amount_pkr: parsed.data.amount });
  if (error) {
    console.error("requestPayout failed", error);
    return { error: friendlyRpcError(error), values };
  }

  revalidatePath("/studio/earnings");
  return { message: "Payout requested. We'll pay it to your account and update the status here." };
}

// ---------------------------------------------------------------------------
// Sample videos (public `samples` bucket, <talent id>/<file>)
// ---------------------------------------------------------------------------

export async function prepareSample(mimeType: string, sizeBytes: number): Promise<PrepareResult> {
  const talent = await requireTalent("/studio/profile");
  blockPreview(talent.id);
  const ext = SAMPLE_TYPES[mimeType as keyof typeof SAMPLE_TYPES];
  if (!ext) return { error: "Use an MP4, MOV or WebM video." };
  if (!(sizeBytes > 0) || sizeBytes > MAX_SAMPLE_BYTES) return { error: "Sample videos must be 100 MB or smaller." };

  const supabase = await createClient();
  const { count } = await supabase.from("talent_samples").select("*", { count: "exact", head: true }).eq("talent_id", talent.id);
  if ((count ?? 0) >= MAX_SAMPLES) return { error: `You can have up to ${MAX_SAMPLES} sample videos. Delete one first.` };

  const path = `${talent.id}/${crypto.randomUUID()}.${ext}`;
  const { data, error } = await supabase.storage.from("samples").createSignedUploadUrl(path);
  if (error || !data) {
    console.error("prepareSample failed", error);
    return { error: "We couldn't start the upload. Please try again." };
  }
  return { path, token: data.token };
}

export async function completeSample(path: string, caption: string): Promise<FormState> {
  const talent = await requireTalent("/studio/profile");
  blockPreview(talent.id);
  if (!path.startsWith(`${talent.id}/`)) return { error: "Invalid request." };
  const cleanCaption = caption.trim().slice(0, 120);

  const supabase = await createClient();
  const { data: exists } = await supabase.storage.from("samples").exists(path);
  if (!exists) return { error: "The upload didn't finish. Please try again." };

  const { error } = await supabase.from("talent_samples").insert({ talent_id: talent.id, storage_path: path, caption: cleanCaption || null });
  if (error) {
    console.error("completeSample failed", error);
    return { error: "We couldn't save that video. Please try again." };
  }
  revalidatePath("/studio/profile");
  updateTag(TALENTS_TAG);
  return { message: "Sample added." };
}

export async function deleteSample(formData: FormData) {
  const talent = await requireTalent("/studio/profile");
  blockPreview(talent.id);
  const id = text(formData, "sampleId");
  if (!z.string().uuid().safeParse(id).success) return;

  const supabase = await createClient();
  const { data } = await supabase.from("talent_samples").delete().eq("id", id).eq("talent_id", talent.id).select("storage_path").maybeSingle();
  if (data?.storage_path) await supabase.storage.from("samples").remove([data.storage_path]); // best effort
  revalidatePath("/studio/profile");
  updateTag(TALENTS_TAG);
}

// ---------------------------------------------------------------------------
// Reviews & support
// ---------------------------------------------------------------------------

export async function replyToReview(_prev: FormState, formData: FormData): Promise<FormState> {
  const talent = await requireTalent("/studio/reviews");
  blockPreview(talent.id);
  const parsed = replySchema.safeParse({ reviewId: text(formData, "reviewId"), reply: text(formData, "reply") });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid reply." };

  const supabase = await createClient();
  const { error } = await supabase.rpc("talent_reply_to_review", { p_review_id: parsed.data.reviewId, p_reply: parsed.data.reply });
  if (error) {
    console.error("replyToReview failed", error);
    return { error: friendlyRpcError(error) };
  }
  revalidatePath("/studio/reviews");
  return { message: parsed.data.reply ? "Reply posted." : "Reply removed." };
}

export async function createTicket(_prev: FormState, formData: FormData): Promise<FormState> {
  const { cookies } = await import("next/headers");
  const { PREVIEW_COOKIE } = await import("./preview");
  if ((await cookies()).get(PREVIEW_COOKIE)?.value === "1") return { error: "Preview mode: this action is disabled." };
  const user = await (await import("@/features/auth/queries")).requireUser("/studio/help");
  const values = { subject: text(formData, "subject"), body: text(formData, "body") };
  const parsed = ticketSchema.safeParse(values);
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error), values };

  const supabase = await createClient();
  const { error } = await supabase.from("support_tickets").insert({ user_id: user.id, subject: parsed.data.subject, body: parsed.data.body });
  if (error) {
    console.error("createTicket failed", error);
    return { error: "We couldn't send that. Please try again.", values };
  }
  revalidatePath("/studio/help");
  return { message: "Sent. Our team will review it." };
}

// ---------------------------------------------------------------------------
// Coupon codes
// ---------------------------------------------------------------------------

const isMissingTable = (error: { code?: string } | null) =>
  error?.code === "PGRST205" || error?.code === "42P01";

async function readFallbackCoupons(talentId: string) {
  const supabase = await createClient();
  const { data } = await supabase.from("talents").select("social_links").eq("id", talentId).maybeSingle();
  const links = ((data?.social_links as Record<string, unknown> | null) ?? {}) as Record<string, unknown>;
  const coupons = Array.isArray(links.coupons) ? (links.coupons as StudioCoupon[]) : [];
  return { links, coupons };
}

export async function createCoupon(_prev: FormState, formData: FormData): Promise<FormState> {
  const talent = await requireTalent("/studio/services");
  blockPreview(talent.id);

  const values = {
    code: text(formData, "code").toUpperCase(),
    discountPct: text(formData, "discountPct"),
    maxUses: text(formData, "maxUses"),
    expiresAt: text(formData, "expiresAt"),
  };
  const parsed = couponSchema.safeParse(values);
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error), values };

  const expiresIso = parsed.data.expiresAt ? new Date(`${parsed.data.expiresAt}T23:59:59+05:00`).toISOString() : null;
  const supabase = await createClient();
  const { error } = await supabase.from("talent_coupons").insert({
    talent_id: talent.id,
    code: parsed.data.code,
    discount_pct: parsed.data.discountPct,
    max_uses: parsed.data.maxUses,
    expires_at: expiresIso,
    active: true,
  });

  if (!error) {
    revalidatePath("/studio/services");
    return { message: `Coupon ${parsed.data.code} added.` };
  }
  if (error.code === "23505") {
    return { fieldErrors: { code: "You already have a coupon with this code" }, values };
  }
  if (!isMissingTable(error)) {
    console.error("createCoupon failed", error);
    return { error: "We couldn't save that coupon. Please try again.", values };
  }

  const { links, coupons } = await readFallbackCoupons(talent.id);
  if (coupons.some((c) => c.code === parsed.data.code)) {
    return { fieldErrors: { code: "You already have a coupon with this code" }, values };
  }
  const nextCoupon: StudioCoupon = {
    id: crypto.randomUUID(),
    code: parsed.data.code,
    discountPct: parsed.data.discountPct,
    maxUses: parsed.data.maxUses,
    usedCount: 0,
    expiresAt: expiresIso,
    active: true,
    createdAt: new Date().toISOString(),
  };
  const { error: fallbackError } = await supabase
    .from("talents")
    .update({ social_links: { ...links, coupons: [nextCoupon, ...coupons] } })
    .eq("id", talent.id);
  if (fallbackError) {
    console.error("createCoupon fallback failed", fallbackError);
    return { error: "We couldn't save that coupon. Please try again.", values };
  }

  revalidatePath("/studio/services");
  return { message: `Coupon ${parsed.data.code} added.` };
}

export async function toggleCoupon(formData: FormData) {
  const talent = await requireTalent("/studio/services");
  blockPreview(talent.id);
  const id = text(formData, "couponId");
  const nextActive = text(formData, "active") === "true";
  if (!z.string().uuid().safeParse(id).success) return;

  const supabase = await createClient();
  const { error } = await supabase
    .from("talent_coupons")
    .update({ active: nextActive })
    .eq("id", id)
    .eq("talent_id", talent.id);

  if (isMissingTable(error)) {
    const { links, coupons } = await readFallbackCoupons(talent.id);
    const updated = coupons.map((c) => (c.id === id ? { ...c, active: nextActive } : c));
    await supabase.from("talents").update({ social_links: { ...links, coupons: updated } }).eq("id", talent.id);
  }
  revalidatePath("/studio/services");
}

export async function deleteCoupon(formData: FormData) {
  const talent = await requireTalent("/studio/services");
  blockPreview(talent.id);
  const id = text(formData, "couponId");
  if (!z.string().uuid().safeParse(id).success) return;

  const supabase = await createClient();
  const { error } = await supabase.from("talent_coupons").delete().eq("id", id).eq("talent_id", talent.id);

  if (isMissingTable(error)) {
    const { links, coupons } = await readFallbackCoupons(talent.id);
    const updated = coupons.filter((c) => c.id !== id);
    await supabase.from("talents").update({ social_links: { ...links, coupons: updated } }).eq("id", talent.id);
  }
  revalidatePath("/studio/services");
}
