import "server-only";
import { connection } from "next/server";
import type { Talent } from "@/data/mock";
import { getCurrentUser } from "@/features/auth/queries";
import { TALENT_SELECT, toTalent, type TalentRow } from "@/features/catalogue/queries";
import { createClient } from "@/lib/supabase/server";

/** Talent ids the signed-in user has saved, or null when signed out. */
export async function getMyFavoriteIds(): Promise<string[] | null> {
  await connection();
  const user = await getCurrentUser();
  if (!user) return null;
  const supabase = await createClient();
  const { data, error } = await supabase.from("favorites").select("talent_id").eq("user_id", user.id);
  if (error) {
    console.error("getMyFavoriteIds failed", error);
    return [];
  }
  return (data ?? []).map((row) => row.talent_id as string);
}

/** The signed-in user's saved creators, newest first, in the catalogue card shape. */
export async function getMyFavoriteTalents(): Promise<Talent[]> {
  await connection();
  const user = await getCurrentUser();
  if (!user) return [];
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("favorites")
    .select(`created_at, talents!inner(${TALENT_SELECT}, status)`)
    .eq("user_id", user.id)
    .eq("talents.status", "approved")
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) {
    console.error("getMyFavoriteTalents failed", error);
    return [];
  }
  return ((data ?? []) as unknown as { talents: TalentRow | null }[])
    .map((row) => (row.talents ? toTalent(row.talents) : null))
    .filter((talent): talent is Talent => talent !== null);
}
