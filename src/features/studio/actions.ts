"use server";

import { revalidatePath } from "next/cache";
import { toFieldErrors, type FormState } from "@/features/auth/schemas";
import { createClient } from "@/lib/supabase/server";
import { z } from "zod";
import { IMAGE_TYPES, MAX_IMAGE_BYTES, MAX_VIDEO_BYTES, VIDEO_TYPES, payoutAccountSchema, payoutRequestSchema, profileSchema, respondSchema, serviceSchema } from "./schemas";
import { buildChecklist, getMyServices, requireTalent } from "./queries";

const text = (formData: FormData, key: string) => String(formData.get(key) ?? "");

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

export async function updateProfile(_prev: FormState, formData: FormData): Promise<FormState> {
  const talent = await requireTalent("/studio/profile"); // server actions are public endpoints: re-check

  const values = {
    displayName: text(formData, "displayName"),
    headline: text(formData, "headline"),
    bio: text(formData, "bio"),
    categoryId: text(formData, "categoryId"),
    socialUrl: text(formData, "socialUrl"),
  };
  const parsed = profileSchema.safeParse(values);
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error), values };
  const { displayName, headline, bio, categoryId, socialUrl } = parsed.data;

  const supabase = await createClient();
  const { data: category } = await supabase.from("categories").select("id").eq("id", categoryId).eq("active", true).maybeSingle();
  if (!category) return { fieldErrors: { categoryId: "Pick a category" }, values };

  const update: Record<string, unknown> = {
    display_name: displayName,
    headline: headline || null,
    bio: bio || null,
    social_links: { primary: socialUrl },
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

  if (categoryId !== talent.categoryId) {
    // Only one primary category per talent (unique index), so demote the old one first.
    await supabase.from("talent_categories").update({ is_primary: false }).eq("talent_id", talent.id).eq("is_primary", true);
    const { error: catError } = await supabase
      .from("talent_categories")
      .upsert({ talent_id: talent.id, category_id: categoryId, is_primary: true }, { onConflict: "talent_id,category_id" });
    if (catError) console.error("updateProfile: category change failed", catError);
  }

  if (oldPaths.length) await supabase.storage.from("avatars").remove(oldPaths); // best effort

  revalidatePath("/studio", "layout");
  return { message: "Profile saved." };
}

/** Saves one of the two fixed services: standard (hours) or urgent (minutes). */
export async function saveService(_prev: FormState, formData: FormData): Promise<FormState> {
  const talent = await requireTalent("/studio/services");

  const values = {
    urgent: text(formData, "urgent"),
    price: text(formData, "price"),
    deliveryValue: text(formData, "deliveryValue"),
    dailyLimit: text(formData, "dailyLimit"),
  };
  const parsed = serviceSchema.safeParse({ ...values, active: formData.get("active") === "on" });
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error), values };
  const { urgent, price, deliveryValue, dailyLimit, active } = parsed.data;

  if (urgent && deliveryValue > 60) return { fieldErrors: { deliveryValue: "Urgent delivery must be 60 minutes or less" }, values };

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
  const { error } = existing
    ? await supabase.from("services").update(row).eq("id", existing.id).eq("talent_id", talent.id)
    : await supabase.from("services").insert({ ...row, talent_id: talent.id, kind: "video" });
  if (error) {
    console.error("saveService failed", error);
    return { error: "We couldn't save that. Please try again.", values };
  }

  revalidatePath("/studio", "layout");
  return { message: urgent ? "Urgent service saved." : "Standard service saved." };
}

/** Availability switch on the overview. Turning it on needs a complete profile. */
export async function setAvailability(_prev: FormState, formData: FormData): Promise<FormState> {
  const talent = await requireTalent();
  const accepting = formData.get("accepting") === "true";
  const awayRaw = text(formData, "awayUntil");

  let awayUntil: string | null = null;
  if (awayRaw) {
    const date = new Date(`${awayRaw}T23:59:59+05:00`); // Pakistan time
    if (Number.isNaN(date.getTime()) || date.getTime() < Date.now()) return { error: "Pick a date in the future." };
    awayUntil = date.toISOString();
  }

  if (accepting) {
    const services = await getMyServices(talent.id);
    const hasActive = Boolean(services.standard?.active || services.urgent?.active);
    const missing = buildChecklist(talent, hasActive).filter((item) => !item.done);
    if (missing.length) return { error: `Finish your profile first: ${missing.map((m) => m.label.toLowerCase()).join(", ")}.` };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("talents")
    .update({ accepting_requests: accepting, away_until: accepting ? null : awayUntil })
    .eq("id", talent.id);
  if (error) {
    console.error("setAvailability failed", error);
    return { error: "We couldn't update that. Please try again." };
  }

  revalidatePath("/studio", "layout");
  return { message: accepting ? "You're accepting requests." : "Requests paused." };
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
  await requireTalent("/studio/requests");

  const parsed = respondSchema.safeParse({
    bookingId: text(formData, "bookingId"),
    decision: text(formData, "decision"),
    reason: text(formData, "reason"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid request." };

  const supabase = await createClient();
  const { error } = await supabase.rpc("talent_respond_to_booking", {
    p_booking_id: parsed.data.bookingId,
    p_accept: parsed.data.decision === "accept",
    p_reason: parsed.data.reason || null,
  });
  if (error) {
    console.error("respondToBooking failed", error);
    return { error: friendlyRpcError(error) };
  }

  revalidatePath("/studio", "layout");
  return { message: parsed.data.decision === "accept" ? "Accepted. Record your video and upload it." : "Request declined." };
}

type PrepareResult = { error: string } | { path: string; token: string };

/** Step 1 of a delivery: validate, then hand the browser a one-time token to upload straight to storage. */
export async function prepareDelivery(bookingId: string, mimeType: string, sizeBytes: number): Promise<PrepareResult> {
  await requireTalent("/studio/deliveries");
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

  const values = {
    method: text(formData, "method"),
    accountTitle: text(formData, "accountTitle"),
    accountNumber: text(formData, "accountNumber"),
    bankName: text(formData, "bankName"),
  };
  const parsed = payoutAccountSchema.safeParse(values);
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error), values };

  const supabase = await createClient();
  const { error } = await supabase.from("payout_accounts").upsert(
    {
      talent_id: talent.id,
      method: parsed.data.method,
      account_title: parsed.data.accountTitle,
      account_number: parsed.data.accountNumber,
      bank_name: parsed.data.method === "bank_transfer" ? parsed.data.bankName : null,
    },
    { onConflict: "talent_id" },
  );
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
