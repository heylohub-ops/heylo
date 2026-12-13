"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/features/auth/queries";
import { toFieldErrors, type FormState } from "@/features/auth/schemas";
import { createClient } from "@/lib/supabase/server";

const helpTicketSchema = z.object({
  subject: z.string().trim().min(3, "Add a short subject").max(120, "Subject is too long"),
  body: z.string().trim().min(10, "Tell us a bit more (at least 10 characters)").max(2000, "Keep it under 2000 characters"),
});

const text = (formData: FormData, key: string) => String(formData.get(key) ?? "");

export async function submitHelpTicket(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser("/help");
  const values = {
    subject: text(formData, "subject"),
    body: text(formData, "body"),
  };

  const parsed = helpTicketSchema.safeParse(values);
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error), values };

  const supabase = await createClient();
  const { error } = await supabase.from("support_tickets").insert({
    user_id: user.id,
    subject: parsed.data.subject,
    body: parsed.data.body,
    status: "open",
  });

  if (error) {
    console.error("submitHelpTicket failed", error);
    return { error: "Could not send your message right now. Please try again.", values };
  }

  revalidatePath("/help");
  revalidatePath("/settings");
  revalidatePath("/admin/support");
  return { message: "Ticket received! Our support team will reply via email soon." };
}
