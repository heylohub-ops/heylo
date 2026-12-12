"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getCurrentUser } from "@/features/auth/queries";
import { createClient } from "@/lib/supabase/server";
import { getMyFavoriteIds } from "./queries";

/** Loaded by the client provider after the static page shell renders. */
export async function loadFavoriteIdsAction(): Promise<{ signedIn: boolean; ids: string[] }> {
  const ids = await getMyFavoriteIds();
  return { signedIn: ids !== null, ids: ids ?? [] };
}

const setFavoriteSchema = z.object({ talentId: z.uuid(), saved: z.boolean() });

export type SetFavoriteResult = { ok: true } | { ok: false; signedOut?: boolean; error: string };

/** Idempotent: `saved` is the state the user wants, so double clicks can't flip it back. */
export async function setFavoriteAction(talentId: string, saved: boolean): Promise<SetFavoriteResult> {
  const parsed = setFavoriteSchema.safeParse({ talentId, saved });
  if (!parsed.success) return { ok: false, error: "This creator can't be saved." };

  const user = await getCurrentUser();
  if (!user) return { ok: false, signedOut: true, error: "Log in to save favourites." };

  const supabase = await createClient();
  const { error } = parsed.data.saved
    ? await supabase
        .from("favorites")
        .upsert({ user_id: user.id, talent_id: parsed.data.talentId }, { onConflict: "user_id,talent_id", ignoreDuplicates: true })
    : await supabase.from("favorites").delete().eq("user_id", user.id).eq("talent_id", parsed.data.talentId);

  if (error) {
    console.error("setFavoriteAction failed", error);
    return { ok: false, error: "Couldn't update your favourites. Try again." };
  }

  revalidatePath("/account");
  revalidatePath("/account/favourites");
  revalidatePath("/account/orders");
  return { ok: true };
}
