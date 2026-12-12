"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/features/auth/queries";
import { toFieldErrors, type FormState } from "@/features/auth/schemas";
import { IMAGE_TYPES, MAX_IMAGE_BYTES } from "@/features/studio/schemas";
import { createClient } from "@/lib/supabase/server";
import { publicFileUrl } from "@/lib/supabase/storage";
import { accountProfileSchema, passwordSchema, supportTicketSchema } from "./schemas";

const text = (formData: FormData, key: string) => String(formData.get(key) ?? "");

export async function updateAccountProfile(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser("/account/profile");
  const values = {
    fullName: text(formData, "fullName"),
    phone: text(formData, "phone"),
  };

  const parsed = accountProfileSchema.safeParse(values);
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error), values };

  const supabase = await createClient();
  let avatarUrl: string | undefined;

  const file = formData.get("avatar");
  if (file instanceof File && file.size > 0) {
    const ext = IMAGE_TYPES[file.type as keyof typeof IMAGE_TYPES];
    if (!ext) return { fieldErrors: { avatar: "Use a JPG, PNG or WebP image." }, values };
    if (file.size > MAX_IMAGE_BYTES) return { fieldErrors: { avatar: "Image must be 5 MB or smaller." }, values };

    const path = `${user.id}/account-${Date.now()}.${ext}`;
    const { error: uploadErr } = await supabase.storage
      .from("avatars")
      .upload(path, file, { contentType: file.type, cacheControl: "31536000" });

    if (uploadErr) {
      console.error("updateAccountProfile avatar upload failed", uploadErr);
      return { fieldErrors: { avatar: "Could not upload photo. Please try again." }, values };
    }
    avatarUrl = publicFileUrl("avatars", path) ?? undefined;
  }

  const updatePayload: { full_name: string; phone: string | null; avatar_url?: string } = {
    full_name: parsed.data.fullName,
    phone: parsed.data.phone || null,
  };
  if (avatarUrl) updatePayload.avatar_url = avatarUrl;

  const { error } = await supabase.from("profiles").update(updatePayload).eq("id", user.id);
  if (error) {
    console.error("updateAccountProfile failed", error);
    return { error: "Could not save your profile. Please try again.", values };
  }

  revalidatePath("/account", "layout");
  revalidatePath("/");
  return { message: "Account details saved." };
}

export async function updateAccountPassword(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireUser("/account/profile");
  const parsed = passwordSchema.safeParse({
    password: text(formData, "password"),
    confirmPassword: text(formData, "confirmPassword"),
  });
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error) };

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    console.error("updateAccountPassword failed", error);
    return { error: error.message || "Could not update password. Please try again." };
  }

  return { message: "Password updated. Use your new password next time you log in." };
}

export async function submitAccountTicket(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser("/account/profile");
  const values = {
    subject: text(formData, "subject"),
    body: text(formData, "body"),
    bookingId: text(formData, "bookingId"),
  };

  const parsed = supportTicketSchema.safeParse(values);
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
    console.error("submitAccountTicket failed", error);
    return { error: "Could not send your message. Please try again.", values };
  }

  revalidatePath("/account", "layout");
  revalidatePath("/admin/support");
  return { message: "Support request sent. We'll follow up shortly." };
}
