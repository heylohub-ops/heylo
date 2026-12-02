"use server";

import { revalidatePath } from "next/cache";
import { toFieldErrors, type FormState } from "@/features/auth/schemas";
import { createClient } from "@/lib/supabase/server";
import { IMAGE_TYPES, MAX_IMAGE_BYTES, profileSchema, serviceSchema } from "./schemas";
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
