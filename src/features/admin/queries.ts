import "server-only";
import { notFound } from "next/navigation";
import { getCurrentUser, requireUser, type CurrentUser } from "@/features/auth/queries";
import { createClient } from "@/lib/supabase/server";

// All reads use the admin's own session. RLS "admin all" policies grant access, so no
// service-role key is needed, and a non-admin who got this far would see nothing.

/** Signed-out → /login. Signed in but not admin → 404, so the admin area isn't advertised. */
export async function requireAdmin(next = "/admin"): Promise<CurrentUser> {
  const user = await requireUser(next);
  if (user.role !== "admin") notFound();
  return user;
}

export async function isAdmin() {
  return (await getCurrentUser())?.role === "admin";
}

export const TALENT_STATUSES = ["pending_review", "approved", "rejected", "suspended", "draft"] as const;
export type TalentStatus = (typeof TALENT_STATUSES)[number];

const DAY = 24 * 60 * 60 * 1000;
export const SIGNUP_DAYS = 30;

export type OverviewStats = {
  totalUsers: number;
  newUsers7d: number;
  talentCounts: Record<TalentStatus, number>;
  totalBookings: number;
  revenuePkr: number;
  signupsByDay: { date: string; count: number }[];
};

export async function getOverviewStats(): Promise<OverviewStats> {
  const supabase = await createClient();
  const now = Date.now();
  const since30 = new Date(now - (SIGNUP_DAYS - 1) * DAY);
  since30.setHours(0, 0, 0, 0);
  const since7 = new Date(now - 7 * DAY).toISOString();

  const countOf = (table: string) => supabase.from(table).select("*", { count: "exact", head: true });

  const [users, users7, talentCounts, bookings, payments, recentSignups] = await Promise.all([
    countOf("profiles"),
    countOf("profiles").gte("created_at", since7),
    getTalentCounts(),
    countOf("bookings"),
    supabase.from("payments").select("amount_pkr, kind").eq("status", "succeeded"),
    supabase.from("profiles").select("created_at").gte("created_at", since30.toISOString()),
  ]);
  logErrors("getOverviewStats", { users, users7, bookings, payments, recentSignups });

  let revenuePkr = 0;
  for (const p of (payments.data ?? []) as { amount_pkr: number; kind: string }[]) {
    revenuePkr += p.kind === "refund" ? -p.amount_pkr : p.amount_pkr;
  }

  // Bucket signups per local day. Fine at launch scale; move to a SQL view when profiles grows large.
  const buckets = new Map<string, number>();
  for (let i = 0; i < SIGNUP_DAYS; i++) {
    buckets.set(dayKey(new Date(since30.getTime() + i * DAY)), 0);
  }
  for (const row of (recentSignups.data ?? []) as { created_at: string }[]) {
    const key = dayKey(new Date(row.created_at));
    if (buckets.has(key)) buckets.set(key, buckets.get(key)! + 1);
  }

  return {
    totalUsers: users.count ?? 0,
    newUsers7d: users7.count ?? 0,
    talentCounts,
    totalBookings: bookings.count ?? 0,
    revenuePkr,
    signupsByDay: [...buckets].map(([date, count]) => ({ date, count })),
  };
}

export async function getTalentCounts(): Promise<Record<TalentStatus, number>> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("talents").select("status");
  if (error) console.error("getTalentCounts failed", error);
  const counts = Object.fromEntries(TALENT_STATUSES.map((s) => [s, 0])) as Record<TalentStatus, number>;
  for (const row of (data ?? []) as { status: TalentStatus }[]) counts[row.status] += 1;
  return counts;
}

/** Supabase returns errors instead of throwing; surface them in the server logs (Vercel → Logs). */
function logErrors(where: string, results: Record<string, { error: unknown }>) {
  for (const [name, result] of Object.entries(results)) {
    if (result.error) console.error(`${where}: ${name} query failed`, result.error);
  }
}

function dayKey(d: Date) {
  return d.toLocaleDateString("en-CA", { timeZone: "Asia/Karachi" }); // YYYY-MM-DD in Pakistan time
}

export type AdminTalent = {
  id: string;
  slug: string;
  displayName: string;
  headline: string | null;
  status: TalentStatus;
  socialUrl: string | null;
  category: string | null;
  email: string | null;
  fullName: string | null;
  createdAt: string;
};

type TalentRow = {
  id: string;
  slug: string;
  display_name: string;
  headline: string | null;
  status: TalentStatus;
  social_links: Record<string, string> | null;
  created_at: string;
  profiles: { email: string | null; full_name: string | null } | null;
  talent_categories: { is_primary: boolean; categories: { name: string } | null }[];
};

export async function getTalents(status: TalentStatus | "all"): Promise<AdminTalent[]> {
  const supabase = await createClient();
  let query = supabase
    .from("talents")
    .select(
      // talents and profiles are also linked through bookings, reviews and favorites, so name the
      // owner foreign key explicitly; a bare `profiles(...)` is ambiguous and PostgREST rejects it.
      "id, slug, display_name, headline, status, social_links, created_at, profiles!talents_user_id_fkey(email, full_name), talent_categories(is_primary, categories(name))",
    )
    .order("created_at", { ascending: status === "pending_review" }) // oldest pending first
    .limit(200);
  if (status !== "all") query = query.eq("status", status);

  const { data, error } = await query;
  if (error) {
    // Throw rather than showing a misleading "No applications waiting".
    console.error("getTalents failed", error);
    throw new Error(`Couldn't load creator applications: ${error.message}`);
  }
  return ((data ?? []) as unknown as TalentRow[]).map((t) => {
    const primary = t.talent_categories.find((c) => c.is_primary) ?? t.talent_categories[0];
    return {
      id: t.id,
      slug: t.slug,
      displayName: t.display_name,
      headline: t.headline,
      status: t.status,
      socialUrl: t.social_links?.primary ?? null,
      category: primary?.categories?.name ?? null,
      email: t.profiles?.email ?? null,
      fullName: t.profiles?.full_name ?? null,
      createdAt: t.created_at,
    };
  });
}

export const USERS_PAGE_SIZE = 50;

export type AdminUser = {
  id: string;
  fullName: string | null;
  email: string | null;
  role: "customer" | "talent" | "admin";
  createdAt: string;
};

export async function getUsers({ q, role, page }: { q?: string; role?: string; page: number }) {
  const supabase = await createClient();
  const from = (page - 1) * USERS_PAGE_SIZE;
  let query = supabase
    .from("profiles")
    .select("id, full_name, email, role, created_at", { count: "exact" })
    .order("created_at", { ascending: false })
    .range(from, from + USERS_PAGE_SIZE - 1);

  if (role === "customer" || role === "talent" || role === "admin") query = query.eq("role", role);

  // Keep only safe characters: PostgREST's `or` filter syntax treats , ( ) as operators.
  const term = (q ?? "").replace(/[^\p{L}\p{N}@.\-_ ]/gu, "").trim().slice(0, 60);
  if (term) query = query.or(`email.ilike.%${term}%,full_name.ilike.%${term}%`);

  const { data, count, error } = await query;
  if (error) console.error("getUsers failed", error);
  const users: AdminUser[] = ((data ?? []) as { id: string; full_name: string | null; email: string | null; role: AdminUser["role"]; created_at: string }[]).map(
    (u) => ({ id: u.id, fullName: u.full_name, email: u.email, role: u.role, createdAt: u.created_at }),
  );
  return { users, total: count ?? 0 };
}
