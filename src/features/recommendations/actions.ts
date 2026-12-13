"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/features/auth/queries";
import { toFieldErrors, type FormState } from "@/features/auth/schemas";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import { recommendationSchema } from "./schemas";

const text = (formData: FormData, key: string) => String(formData.get(key) ?? "");

export async function submitCreatorRecommendation(_prev: FormState, formData: FormData): Promise<FormState> {
  const values = {
    creatorName: text(formData, "creatorName"),
    categorySlug: text(formData, "categorySlug"),
    socialHandle: text(formData, "socialHandle"),
    reason: text(formData, "reason"),
    recommenderName: text(formData, "recommenderName"),
    recommenderEmail: text(formData, "recommenderEmail"),
  };

  const parsed = recommendationSchema.safeParse(values);
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error), values };

  const data = parsed.data;
  if (!isSupabaseConfigured) {
    return {
      message: `Thanks! We've noted your recommendation for ${data.creatorName}.`,
    };
  }

  const user = await getCurrentUser();
  const supabase = await createClient();

  const { error } = await supabase.from("creator_recommendations").insert({
    submitted_by: user?.id ?? null,
    creator_name: data.creatorName,
    category_slug: data.categorySlug || null,
    social_handle: data.socialHandle || null,
    reason: data.reason || null,
    recommender_name: data.recommenderName || user?.fullName || null,
    recommender_email: data.recommenderEmail || user?.email || null,
    status: "new",
  });

  if (error) {
    // Graceful fallback if creator_recommendations migration hasn't been applied yet and user is signed in.
    const missingTable = error.code === "42P01" || error.code === "PGRST205";
    if (missingTable && user) {
      const details = [
        `Creator: ${data.creatorName}`,
        data.categorySlug && `Category: ${data.categorySlug}`,
        data.socialHandle && `Social: ${data.socialHandle}`,
        data.reason && `Reason: ${data.reason}`,
      ]
        .filter(Boolean)
        .join("\n");

      const { error: ticketErr } = await supabase.from("support_tickets").insert({
        user_id: user.id,
        subject: `[Creator Recommendation] ${data.creatorName}`,
        body: details,
        status: "open",
      });
      if (!ticketErr) {
        revalidatePath("/admin/support");
        revalidatePath("/admin/recommendations");
        return {
          message: `Thanks! Your recommendation for ${data.creatorName} has been sent to the HEYLO team.`,
        };
      }
    }

    console.error("submitCreatorRecommendation failed", error);
    return { error: "Could not submit your recommendation right now. Please try again.", values };
  }

  revalidatePath("/recommend");
  revalidatePath("/admin/recommendations");
  return {
    message: `Thanks! We've received your recommendation for ${data.creatorName}. Our talent team reviews every request.`,
  };
}
