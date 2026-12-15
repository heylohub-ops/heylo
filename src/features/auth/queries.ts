import "server-only";
import { cache } from "react";
import { cacheLife, cacheTag } from "next/cache";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createPublicClient } from "@/lib/supabase/public";
import { createClient } from "@/lib/supabase/server";

export type UserRole = "customer" | "talent" | "admin";

export type CurrentUser = {
  id: string;
  email: string | null;
  role: UserRole;
  fullName: string | null;
  avatarUrl: string | null;
};

/**
 * Just the signed-in user's id, or null. Verified locally from the JWT (no network call), so queries that
 * only need the id can start immediately instead of waiting on the profile lookup in getCurrentUser.
 */
export const getAuthUserId = cache(async (): Promise<string | null> => {
  await connection();
  if (!isSupabaseConfigured) return null;
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  return data?.claims?.sub ?? null;
});

/** Like requireUser, but id only: no profile round trip. */
export async function requireUserId(next: string): Promise<string> {
  const id = await getAuthUserId();
  if (!id) redirect(`/login?next=${encodeURIComponent(next)}`);
  return id;
}

/**
 * The signed-in user, or null. Reads cookies, so call it inside <Suspense>.
 * React's cache() de-duplicates calls within one request (navbar + page share one lookup).
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, full_name, email, avatar_url")
    .eq("id", claims.sub)
    .maybeSingle();

  return {
    id: claims.sub,
    email: (profile?.email as string | null) ?? (claims.email as string | undefined) ?? null,
    role: (profile?.role as UserRole | undefined) ?? "customer",
    fullName: (profile?.full_name as string | null) ?? null,
    avatarUrl: (profile?.avatar_url as string | null) ?? null,
  };
});

/** Like getCurrentUser, but sends signed-out visitors to /login and back afterwards. */
export async function requireUser(next: string): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`);
  return user;
}

export type TalentApplication = {
  id: string;
  slug: string;
  displayName: string;
  status: "draft" | "pending_review" | "approved" | "rejected" | "suspended";
};

export async function getMyTalentApplication(userId: string): Promise<TalentApplication | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("talents")
    .select("id, slug, display_name, status")
    .eq("user_id", userId)
    .maybeSingle();
  if (!data) return null;
  return { id: data.id, slug: data.slug, displayName: data.display_name, status: data.status };
}

export type Category = { id: string; name: string };

/** Public reference data, cached on the server across requests. */
export async function getActiveCategories(): Promise<Category[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("categories");

  if (!isSupabaseConfigured) return [];
  const { data } = await createPublicClient()
    .from("categories")
    .select("id, name")
    .eq("active", true)
    .order("sort_order");
  return (data ?? []) as Category[];
}
