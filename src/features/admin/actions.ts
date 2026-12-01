"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "./queries";

const decisionSchema = z.object({
  talentId: z.string().uuid(),
  decision: z.enum(["approve", "reject", "suspend"]),
});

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
}
