import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { requireUser } from "@/features/auth/queries";
import { createClient } from "@/lib/supabase/server";
import { publicFileUrl } from "@/lib/supabase/storage";

export type StudioTalent = {
  id: string;
  userId: string;
  slug: string;
  displayName: string;
  headline: string | null;
  bio: string | null;
  avatarPath: string | null;
  coverPath: string | null;
  avatarUrl: string | null;
  coverUrl: string | null;
  socialUrl: string | null;
  categoryId: string | null;
  acceptingRequests: boolean;
  awayUntil: string | null;
  ratingAvg: number;
  ratingCount: number;
  feePctOverride: number | null;
};

type TalentRow = {
  id: string;
  user_id: string;
  slug: string;
  display_name: string;
  headline: string | null;
  bio: string | null;
  avatar_path: string | null;
  cover_path: string | null;
  social_links: Record<string, string> | null;
  accepting_requests: boolean;
  away_until: string | null;
  rating_avg: number | string;
  rating_count: number;
  platform_fee_pct_override: number | string | null;
  status: string;
  talent_categories: { category_id: string; is_primary: boolean }[];
};

/**
 * The signed-in creator's own approved talent row. Signed-out → /login. Anyone who isn't an
 * approved creator (never applied, pending, rejected, suspended) is sent to the application page,
 * which shows them their status. RLS is the real gate; this is just the friendly one.
 */
export async function requireTalent(next = "/studio"): Promise<StudioTalent> {
  const user = await requireUser(next);
  return loadTalent(user.id);
}

// De-duplicated per request: the layout gate and the page both ask.
const loadTalent = cache(async (userId: string): Promise<StudioTalent> => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("talents")
    .select(
      "id, user_id, slug, display_name, headline, bio, avatar_path, cover_path, social_links, accepting_requests, away_until, rating_avg, rating_count, platform_fee_pct_override, status, talent_categories(category_id, is_primary)",
    )
    .eq("user_id", userId)
    .maybeSingle();
  if (error) {
    console.error("requireTalent failed", error);
    throw new Error("Couldn't load your creator profile.");
  }
  const row = data as unknown as TalentRow | null;
  if (!row || row.status !== "approved") redirect("/join/apply");

  const primary = row.talent_categories.find((c) => c.is_primary) ?? row.talent_categories[0];
  return {
    id: row.id,
    userId: row.user_id,
    slug: row.slug,
    displayName: row.display_name,
    headline: row.headline,
    bio: row.bio,
    avatarPath: row.avatar_path,
    coverPath: row.cover_path,
    avatarUrl: publicFileUrl("avatars", row.avatar_path),
    coverUrl: publicFileUrl("avatars", row.cover_path),
    socialUrl: row.social_links?.primary ?? null,
    categoryId: primary?.category_id ?? null,
    acceptingRequests: row.accepting_requests,
    awayUntil: row.away_until,
    ratingAvg: Number(row.rating_avg),
    ratingCount: row.rating_count,
    feePctOverride: row.platform_fee_pct_override === null ? null : Number(row.platform_fee_pct_override),
  };
});

export type StudioService = {
  id: string;
  urgent: boolean;
  price: number;
  deliveryHours: number | null;
  deliveryMinutes: number | null;
  dailyLimit: number | null;
  active: boolean;
};

export async function getMyServices(talentId: string): Promise<{ standard: StudioService | null; urgent: StudioService | null }> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("services")
    .select("id, is_urgent, price_pkr, delivery_hours, delivery_minutes, daily_limit, active")
    .eq("talent_id", talentId)
    .eq("kind", "video");
  if (error) console.error("getMyServices failed", error);

  const rows = ((data ?? []) as {
    id: string;
    is_urgent: boolean;
    price_pkr: number;
    delivery_hours: number | null;
    delivery_minutes: number | null;
    daily_limit: number | null;
    active: boolean;
  }[]).map<StudioService>((s) => ({
    id: s.id,
    urgent: s.is_urgent,
    price: s.price_pkr,
    deliveryHours: s.delivery_hours,
    deliveryMinutes: s.delivery_minutes,
    dailyLimit: s.daily_limit,
    active: s.active,
  }));
  return { standard: rows.find((s) => !s.urgent) ?? null, urgent: rows.find((s) => s.urgent) ?? null };
}

/** Commission the creator will be charged: their own deal if set, else the platform default. */
export async function getFeePct(talent: Pick<StudioTalent, "feePctOverride">): Promise<number> {
  if (talent.feePctOverride !== null) return talent.feePctOverride;
  const supabase = await createClient();
  const { data, error } = await supabase.from("platform_settings").select("platform_fee_pct").maybeSingle();
  if (error) console.error("getFeePct failed", error);
  return data ? Number(data.platform_fee_pct) : 20;
}

export type Checklist = { key: string; label: string; done: boolean; href: string }[];

export function buildChecklist(talent: StudioTalent, hasActiveService: boolean): Checklist {
  return [
    { key: "avatar", label: "Add a profile photo", done: Boolean(talent.avatarPath), href: "/studio/profile" },
    { key: "cover", label: "Add a cover image", done: Boolean(talent.coverPath), href: "/studio/profile" },
    { key: "bio", label: "Write a short bio (20+ characters)", done: (talent.bio ?? "").trim().length >= 20, href: "/studio/profile" },
    { key: "service", label: "Set a price for your video message", done: hasActiveService, href: "/studio/services" },
  ];
}

/** Live-safe stats. Bookings don't exist until the fan booking flow ships, so these start at zero. */
export async function getStudioStats(talentId: string) {
  const supabase = await createClient();
  const startOfMonth = new Date();
  startOfMonth.setDate(1);
  startOfMonth.setHours(0, 0, 0, 0);

  const [newRequests, inProgress, earnings] = await Promise.all([
    supabase.from("bookings").select("*", { count: "exact", head: true }).eq("talent_id", talentId).eq("status", "paid"),
    supabase.from("bookings").select("*", { count: "exact", head: true }).eq("talent_id", talentId).eq("status", "accepted"),
    supabase
      .from("ledger_entries")
      .select("amount_pkr")
      .eq("talent_id", talentId)
      .in("entry_type", ["earning", "reversal"])
      .gte("created_at", startOfMonth.toISOString()),
  ]);
  for (const [name, r] of Object.entries({ newRequests, inProgress, earnings })) {
    if (r.error) console.error(`getStudioStats: ${name} failed`, r.error);
  }
  const monthEarningsPkr = ((earnings.data ?? []) as { amount_pkr: number }[]).reduce((sum, e) => sum + e.amount_pkr, 0);
  return { newRequests: newRequests.count ?? 0, inProgress: inProgress.count ?? 0, monthEarningsPkr };
}
