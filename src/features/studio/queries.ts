import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { requireUserId } from "@/features/auth/queries";
import { createClient } from "@/lib/supabase/server";
import { publicFileUrl } from "@/lib/supabase/storage";
import { PREVIEW_COOKIE, isPreviewTalentId, previewTalent } from "./preview";
import { PAYOUT_METHODS } from "./schemas";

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
  instagram: string | null;
  youtube: string | null;
  tiktok: string | null;
  categoryId: string | null;
  extraCategoryIds: string[];
  acceptingRequests: boolean;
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
  rating_avg: number | string;
  rating_count: number;
  platform_fee_pct_override: number | string | null;
  status: string;
  talent_categories: { category_id: string; is_primary: boolean }[];
};

async function isPreviewMode(): Promise<boolean> {
  const cookieStore = await cookies();
  return cookieStore.get(PREVIEW_COOKIE)?.value === "1";
}

/**
 * The signed-in creator's own approved talent row. Signed-out → /login. Anyone who isn't an
 * approved creator (never applied, pending, rejected, suspended) is sent to the application page,
 * which shows them their status. RLS is the real gate; this is just the friendly one.
 */
export async function requireTalent(next = "/studio"): Promise<StudioTalent> {
  if (await isPreviewMode()) return previewTalent;
  return loadTalent(await requireUserId(next));
}

// De-duplicated per request: the layout gate and the page both ask.
const loadTalent = cache(async (userId: string): Promise<StudioTalent> => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("talents")
    .select(
      "id, user_id, slug, display_name, headline, bio, avatar_path, cover_path, social_links, accepting_requests, rating_avg, rating_count, platform_fee_pct_override, status, talent_categories(category_id, is_primary)",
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
    instagram: row.social_links?.instagram ?? null,
    youtube: row.social_links?.youtube ?? null,
    tiktok: row.social_links?.tiktok ?? null,
    categoryId: primary?.category_id ?? null,
    extraCategoryIds: row.talent_categories.filter((c) => c !== primary).map((c) => c.category_id),
    acceptingRequests: row.accepting_requests,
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
  if (isPreviewTalentId(talentId)) {
    return {
      standard: { id: "preview-service-standard", urgent: false, price: 15000, deliveryHours: 72, deliveryMinutes: null, dailyLimit: 10, active: true },
      urgent: { id: "preview-service-urgent", urgent: true, price: 25000, deliveryHours: null, deliveryMinutes: 60, dailyLimit: 3, active: true },
    };
  }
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
export async function getFeePct(talent: Pick<StudioTalent, "id" | "feePctOverride">): Promise<number> {
  if (talent.feePctOverride !== null) return talent.feePctOverride;
  if (isPreviewTalentId(talent.id)) return 20;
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

async function getTipsCollectedPkr(talentId: string): Promise<number> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("bookings")
    .select("tip_pkr")
    .eq("talent_id", talentId)
    .in("status", ["delivered", "completed"]);
  if (error) return 0; // tip_pkr column may not be migrated yet on preview databases
  return ((data ?? []) as { tip_pkr: number | null }[]).reduce((sum, r) => sum + (r.tip_pkr ?? 0), 0);
}

/** Live-safe stats. Bookings don't exist until the fan booking flow ships, so these start at zero. */
export async function getStudioStats(talentId: string) {
  await connection();
  if (isPreviewTalentId(talentId)) {
    return { newRequests: 3, dueSoon: 1, monthEarningsPkr: 186000, tipsCollectedPkr: 12500 };
  }
  const supabase = await createClient();
  const startOfMonth = new Date();
  startOfMonth.setDate(1);
  startOfMonth.setHours(0, 0, 0, 0);

  const dueBefore = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
  const [newRequests, dueSoon, earnings, tipsCollectedPkr] = await Promise.all([
    supabase.from("bookings").select("*", { count: "exact", head: true }).eq("talent_id", talentId).eq("status", "requested"),
    supabase.from("bookings").select("*", { count: "exact", head: true }).eq("talent_id", talentId).in("status", ["paid", "accepted", "in_progress"]).lte("due_at", dueBefore),
    supabase
      .from("ledger_entries")
      .select("amount_pkr")
      .eq("talent_id", talentId)
      .in("entry_type", ["earning", "reversal"])
      .gte("created_at", startOfMonth.toISOString()),
    getTipsCollectedPkr(talentId),
  ]);
  for (const [name, r] of Object.entries({ newRequests, dueSoon, earnings })) {
    if (r.error) console.error(`getStudioStats: ${name} failed`, r.error);
  }
  const monthEarningsPkr = ((earnings.data ?? []) as { amount_pkr: number }[]).reduce((sum, e) => sum + e.amount_pkr, 0);
  return { newRequests: newRequests.count ?? 0, dueSoon: dueSoon.count ?? 0, monthEarningsPkr, tipsCollectedPkr };
}

// ---------------------------------------------------------------------------
// Requests & deliveries
// ---------------------------------------------------------------------------

export type BookingStatus =
  | "requested" | "pending_payment" | "payment_under_review" | "paid" | "accepted" | "in_progress"
  | "delivered" | "completed" | "declined" | "expired" | "cancelled" | "refunded" | "disputed";

export const REQUEST_TABS = {
  new: { label: "New requests", statuses: ["requested"] },
  awaiting_payment: { label: "Awaiting payment", statuses: ["pending_payment", "payment_under_review"] },
  active: { label: "To deliver", statuses: ["paid", "accepted", "in_progress"] },
  done: { label: "Delivered", statuses: ["delivered", "completed", "disputed"] },
  rejected: { label: "Rejected", statuses: ["declined"] },
  closed: { label: "Closed", statuses: ["expired", "cancelled", "refunded"] },
} as const satisfies Record<string, { label: string; statuses: readonly BookingStatus[] }>;
export type RequestTab = keyof typeof REQUEST_TABS;

export type StudioBooking = {
  id: string;
  refCode: string;
  status: BookingStatus;
  isUrgent: boolean;
  serviceTitle: string;
  recipientName: string;
  fromName: string | null;
  occasion: string;
  occasionLabel: string;
  instructions: string;
  isGift: boolean;
  allowPublicShare: boolean;
  earningsPkr: number;
  dueAt: string | null;
  paidAt: string | null;
  deliveredAt: string | null;
  declineReason: string | null;
  createdAt: string;
  video: { path: string; url: string | null } | null;
};

type BookingRow = {
  id: string;
  ref_code: string;
  status: BookingStatus;
  is_urgent: boolean;
  service_title: string;
  recipient_name: string;
  from_name: string | null;
  occasion: string;
  instructions: string;
  is_gift: boolean;
  allow_public_share: boolean;
  talent_earnings_pkr: number;
  due_at: string | null;
  paid_at: string | null;
  delivered_at: string | null;
  decline_reason: string | null;
  created_at: string;
  occasions: { label: string } | null;
  deliveries: { storage_path: string; is_current: boolean }[];
};

const SIGNED_URL_SECONDS = 60 * 60;

function previewBookings(): StudioBooking[] {
  const now = Date.now();
  const iso = (ms: number) => new Date(ms).toISOString();
  return [
    { id: "pb1", refCode: "HL-2401", status: "paid", isUrgent: false, serviceTitle: "Personal video", recipientName: "Ayesha", fromName: "Hamza", occasion: "birthday", occasionLabel: "Birthday", instructions: "Wish Ayesha a happy 25th birthday and mention her love for cricket!", isGift: true, allowPublicShare: false, earningsPkr: 12000, dueAt: iso(now + 1000*60*60*30), paidAt: iso(now - 1000*60*60*2), deliveredAt: null, declineReason: null, createdAt: iso(now - 1000*60*60*2), video: null },
    { id: "pb2", refCode: "HL-2402", status: "paid", isUrgent: true, serviceTitle: "Urgent video", recipientName: "Bilal", fromName: "Sara", occasion: "motivation", occasionLabel: "Pep talk", instructions: "Give Bilal a hype message before his job interview tomorrow morning.", isGift: false, allowPublicShare: false, earningsPkr: 20000, dueAt: iso(now + 1000*60*45), paidAt: iso(now - 1000*60*20), deliveredAt: null, declineReason: null, createdAt: iso(now - 1000*60*20), video: null },
    { id: "pb3", refCode: "HL-2403", status: "paid", isUrgent: false, serviceTitle: "Personal video", recipientName: "Noor", fromName: "Ali", occasion: "love_celebrations", occasionLabel: "Anniversary", instructions: "Anniversary wish for Noor from Ali. Mention their trip to Hunza.", isGift: true, allowPublicShare: true, earningsPkr: 12000, dueAt: iso(now + 1000*60*60*48), paidAt: iso(now - 1000*60*60*5), deliveredAt: null, declineReason: null, createdAt: iso(now - 1000*60*60*5), video: null },
    { id: "pb4", refCode: "HL-2398", status: "accepted", isUrgent: false, serviceTitle: "Personal video", recipientName: "Zain", fromName: "Maham", occasion: "birthday", occasionLabel: "Birthday", instructions: "Funny birthday message for Zain, tease him about always being late.", isGift: false, allowPublicShare: false, earningsPkr: 12000, dueAt: iso(now + 1000*60*60*10), paidAt: iso(now - 1000*60*60*26), deliveredAt: null, declineReason: null, createdAt: iso(now - 1000*60*60*26), video: null },
    { id: "pb5", refCode: "HL-2390", status: "delivered", isUrgent: false, serviceTitle: "Personal video", recipientName: "Hira", fromName: "Usman", occasion: "just_because", occasionLabel: "Just because", instructions: "A sweet just-because message.", isGift: true, allowPublicShare: false, earningsPkr: 12000, dueAt: iso(now - 1000*60*60*20), paidAt: iso(now - 1000*60*60*72), deliveredAt: iso(now - 1000*60*60*18), declineReason: null, createdAt: iso(now - 1000*60*60*72), video: { path: "preview/sample.mp4", url: "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4" } },
    { id: "pb6", refCode: "HL-2381", status: "completed", isUrgent: false, serviceTitle: "Personal video", recipientName: "Fatima", fromName: "Omar", occasion: "eid", occasionLabel: "Eid", instructions: "Eid Mubarak wish for the whole family.", isGift: false, allowPublicShare: true, earningsPkr: 12000, dueAt: iso(now - 1000*60*60*96), paidAt: iso(now - 1000*60*60*120), deliveredAt: iso(now - 1000*60*60*100), declineReason: null, createdAt: iso(now - 1000*60*60*120), video: { path: "preview/sample.mp4", url: "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4" } },
    { id: "pb7", refCode: "HL-2375", status: "declined", isUrgent: false, serviceTitle: "Personal video", recipientName: "Unknown", fromName: null, occasion: "other", occasionLabel: "Something else", instructions: "Please say something inappropriate.", isGift: false, allowPublicShare: false, earningsPkr: 12000, dueAt: null, paidAt: iso(now - 1000*60*60*200), deliveredAt: null, declineReason: "Request asked for something I can't do.", createdAt: iso(now - 1000*60*60*200), video: null },
  ];
}

function previewEarnings(): EarningsData {
  const now = Date.now();
  const iso = (ms: number) => new Date(ms).toISOString();
  return {
    balancePkr: 186000,
    requestedPkr: 50000,
    availablePkr: 136000,
    awaitingPkr: 44000,
    lifetimeEarnedPkr: 420000,
    tipsCollectedPkr: 12500,
    paidOutPkr: 234000,
    account: { method: "jazzcash", accountTitle: "Aryan Khan", accountNumber: "03001234567", bankName: null },
    ledger: [
      { id: 5, type: "earning", amountPkr: 12000, description: "Booking HL-2390 completed", createdAt: iso(now - 1000*60*60*18) },
      { id: 4, type: "earning", amountPkr: 12000, description: "Booking HL-2381 completed", createdAt: iso(now - 1000*60*60*100) },
      { id: 3, type: "payout", amountPkr: -50000, description: "Payout to JazzCash", createdAt: iso(now - 1000*60*60*24*7) },
      { id: 2, type: "earning", amountPkr: 20000, description: "Booking HL-2360 completed", createdAt: iso(now - 1000*60*60*24*10) },
      { id: 1, type: "earning", amountPkr: 12000, description: "Booking HL-2355 completed", createdAt: iso(now - 1000*60*60*24*14) },
    ],
    payouts: [
      { id: "pp1", amountPkr: 50000, status: "paid", method: "jazzcash", destination: "03001234567", reference: "JC-9912", createdAt: iso(now - 1000*60*60*24*8), paidAt: iso(now - 1000*60*60*24*7) },
      { id: "pp2", amountPkr: 50000, status: "processing", method: "jazzcash", destination: "03001234567", reference: null, createdAt: iso(now - 1000*60*60*24*1), paidAt: null },
    ],
  };
}

/** The creator's bookings in the given statuses. Most urgent deadline first for open work. */
export async function getMyBookings(
  talentId: string,
  statuses: readonly BookingStatus[],
  { withVideos = false }: { withVideos?: boolean } = {},
): Promise<StudioBooking[]> {
  await connection();
  if (isPreviewTalentId(talentId)) return previewBookings().filter((b) => statuses.includes(b.status));
  const supabase = await createClient();
  const open = statuses.some((s) => s === "requested" || s === "paid" || s === "accepted" || s === "in_progress");
  const { data, error } = await supabase
    .from("bookings")
    .select(
      "id, ref_code, status, is_urgent, service_title, recipient_name, from_name, occasion, instructions, is_gift, allow_public_share, talent_earnings_pkr, due_at, paid_at, delivered_at, decline_reason, created_at, occasions(label), deliveries(storage_path, is_current)",
    )
    .eq("talent_id", talentId)
    .in("status", [...statuses])
    .order(open ? "due_at" : "created_at", { ascending: open, nullsFirst: false })
    .limit(100);
  if (error) {
    console.error("getMyBookings failed", error);
    throw new Error(`Couldn't load your requests: ${error.message}`);
  }

  const rows = (data ?? []) as unknown as BookingRow[];
  return Promise.all(
    rows.map(async (r) => {
      const current = r.deliveries.find((d) => d.is_current);
      let video: StudioBooking["video"] = null;
      if (current) {
        let url: string | null = null;
        if (withVideos) {
          const signed = await supabase.storage.from("deliveries").createSignedUrl(current.storage_path, SIGNED_URL_SECONDS);
          if (signed.error) console.error("createSignedUrl failed", signed.error);
          url = signed.data?.signedUrl ?? null;
        }
        video = { path: current.storage_path, url };
      }
      return {
        id: r.id,
        refCode: r.ref_code,
        status: r.status,
        isUrgent: r.is_urgent,
        serviceTitle: r.service_title,
        recipientName: r.recipient_name,
        fromName: r.from_name,
        occasion: r.occasion,
        occasionLabel: r.occasions?.label ?? r.occasion,
        instructions: r.instructions,
        isGift: r.is_gift,
        allowPublicShare: r.allow_public_share,
        earningsPkr: r.talent_earnings_pkr,
        dueAt: r.due_at,
        paidAt: r.paid_at,
        deliveredAt: r.delivered_at,
        declineReason: r.decline_reason,
        createdAt: r.created_at,
        video,
      };
    }),
  );
}

export async function getRequestCounts(talentId: string): Promise<Record<RequestTab, number>> {
  if (isPreviewTalentId(talentId)) {
    const all = previewBookings();
    const counts = { new: 0, awaiting_payment: 0, active: 0, done: 0, rejected: 0, closed: 0 } as Record<RequestTab, number>;
    (Object.keys(REQUEST_TABS) as RequestTab[]).forEach((t) => { counts[t] = all.filter((b) => (REQUEST_TABS[t].statuses as readonly BookingStatus[]).includes(b.status)).length; });
    return counts;
  }
  const supabase = await createClient();
  const tabs = Object.keys(REQUEST_TABS) as RequestTab[];
  // One cheap head-only count per tab, in parallel, instead of downloading every booking row.
  const results = await Promise.all(
    tabs.map((t) =>
      supabase.from("bookings").select("*", { count: "exact", head: true }).eq("talent_id", talentId).in("status", [...REQUEST_TABS[t].statuses]),
    ),
  );
  const counts = { new: 0, awaiting_payment: 0, active: 0, done: 0, rejected: 0, closed: 0 } as Record<RequestTab, number>;
  results.forEach((r, i) => {
    if (r.error) console.error("getRequestCounts failed", r.error);
    counts[tabs[i]] = r.count ?? 0;
  });
  return counts;
}

/** New-request count for the sidebar badge. */
export async function getNewRequestCount(talentId: string): Promise<number> {
  if (isPreviewTalentId(talentId)) return 3;
  const supabase = await createClient();
  const { count } = await supabase.from("bookings").select("*", { count: "exact", head: true }).eq("talent_id", talentId).eq("status", "requested");
  return count ?? 0;
}

export type StudioNotification = {
  id: string;
  kind: string;
  title: string;
  body: string;
  href: string;
  readAt: string | null;
  createdAt: string;
};

/** Recent in-app notifications for the signed-in creator. */
export async function getMyNotifications(userId: string): Promise<StudioNotification[]> {
  await connection();
  if (userId === previewTalent.userId) return [];
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("notifications")
    .select("id, kind, title, body, href, read_at, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(15);
  if (error) {
    console.error("getMyNotifications failed", error);
    return [];
  }
  return ((data ?? []) as {
    id: string;
    kind: string;
    title: string;
    body: string;
    href: string;
    read_at: string | null;
    created_at: string;
  }[]).map((n) => ({
    id: n.id,
    kind: n.kind,
    title: n.title,
    body: n.body,
    href: n.href,
    readAt: n.read_at,
    createdAt: n.created_at,
  }));
}

const DAY_MS = 24 * 60 * 60 * 1000;
const dayKey = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: "Asia/Karachi" });

/** Daily earnings (PKR) and new requests for the last `days` days, oldest first. Powers the charts. */
export async function getStudioTrends(talentId: string, days = 30) {
  await connection();
  if (isPreviewTalentId(talentId)) {
    const since = new Date(Date.now() - (days - 1) * DAY_MS);
    return Array.from({ length: days }, (_, i) => {
      const d = new Date(since.getTime() + i * DAY_MS);
      return { label: d.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "Asia/Karachi" }), earnedPkr: i % 4 === 0 ? 12000 : i % 3 === 0 ? 24000 : 0, requests: i % 5 === 0 ? 2 : i % 3 === 0 ? 1 : 0 };
    });
  }
  const supabase = await createClient();
  const since = new Date(Date.now() - (days - 1) * DAY_MS);
  since.setHours(0, 0, 0, 0);
  const [ledger, bookings] = await Promise.all([
    supabase.from("ledger_entries").select("amount_pkr, created_at").eq("talent_id", talentId).in("entry_type", ["earning", "reversal"]).gte("created_at", since.toISOString()),
    supabase.from("bookings").select("paid_at").eq("talent_id", talentId).not("paid_at", "is", null).gte("paid_at", since.toISOString()),
  ]);
  if (ledger.error) console.error("getStudioTrends: ledger failed", ledger.error);
  if (bookings.error) console.error("getStudioTrends: bookings failed", bookings.error);

  const earned = new Map<string, number>();
  for (const e of (ledger.data ?? []) as { amount_pkr: number; created_at: string }[]) {
    const k = dayKey(new Date(e.created_at));
    earned.set(k, (earned.get(k) ?? 0) + e.amount_pkr);
  }
  const requested = new Map<string, number>();
  for (const b of (bookings.data ?? []) as { paid_at: string }[]) {
    const k = dayKey(new Date(b.paid_at));
    requested.set(k, (requested.get(k) ?? 0) + 1);
  }
  const series = Array.from({ length: days }, (_, i) => {
    const d = new Date(since.getTime() + i * DAY_MS);
    const k = dayKey(d);
    return {
      label: d.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "Asia/Karachi" }),
      earnedPkr: earned.get(k) ?? 0,
      requests: requested.get(k) ?? 0,
    };
  });
  return series;
}

// ---------------------------------------------------------------------------
// Earnings & payouts
// ---------------------------------------------------------------------------

export type PayoutMethod = keyof typeof PAYOUT_METHODS;

export type PayoutAccount = { method: PayoutMethod; accountTitle: string; accountNumber: string; bankName: string | null };

export type LedgerRow = { id: number; type: "earning" | "reversal" | "payout" | "adjustment"; amountPkr: number; description: string | null; createdAt: string };

export type PayoutRow = {
  id: string;
  amountPkr: number;
  status: "pending" | "processing" | "paid" | "failed" | "cancelled";
  method: string | null;
  destination: string | null;
  reference: string | null;
  createdAt: string;
  paidAt: string | null;
};

export type EarningsData = {
  balancePkr: number; // ledger balance: earned minus paid out
  requestedPkr: number; // payouts requested/processing, not yet paid
  availablePkr: number; // balance - requested
  awaitingPkr: number; // earnings on bookings not completed yet
  lifetimeEarnedPkr: number;
  tipsCollectedPkr: number;
  paidOutPkr: number;
  account: PayoutAccount | null;
  ledger: LedgerRow[];
  payouts: PayoutRow[];
};

export async function getEarnings(talentId: string): Promise<EarningsData> {
  if (isPreviewTalentId(talentId)) return previewEarnings();
  const supabase = await createClient();
  const [ledger, payouts, open, account, tipsCollectedPkr] = await Promise.all([
    supabase.from("ledger_entries").select("id, entry_type, amount_pkr, description, created_at").eq("talent_id", talentId).order("created_at", { ascending: false }).order("id", { ascending: false }),
    supabase.from("payouts").select("id, amount_pkr, status, method, destination, reference, created_at, paid_at").eq("talent_id", talentId).order("created_at", { ascending: false }).limit(50),
    supabase.from("bookings").select("talent_earnings_pkr").eq("talent_id", talentId).in("status", ["paid", "accepted", "in_progress", "delivered", "disputed"]),
    supabase.from("payout_accounts").select("method, account_title, account_number, bank_name").eq("talent_id", talentId).maybeSingle(),
    getTipsCollectedPkr(talentId),
  ]);
  for (const [name, r] of Object.entries({ ledger, payouts, open, account })) {
    if (r.error) console.error(`getEarnings: ${name} failed`, r.error);
  }

  const ledgerRows = ((ledger.data ?? []) as { id: number; entry_type: LedgerRow["type"]; amount_pkr: number; description: string | null; created_at: string }[]).map<LedgerRow>((e) => ({
    id: e.id,
    type: e.entry_type,
    amountPkr: e.amount_pkr,
    description: e.description,
    createdAt: e.created_at,
  }));
  const payoutRows = ((payouts.data ?? []) as { id: string; amount_pkr: number; status: PayoutRow["status"]; method: string | null; destination: string | null; reference: string | null; created_at: string; paid_at: string | null }[]).map<PayoutRow>((p) => ({
    id: p.id,
    amountPkr: p.amount_pkr,
    status: p.status,
    method: p.method,
    destination: p.destination,
    reference: p.reference,
    createdAt: p.created_at,
    paidAt: p.paid_at,
  }));

  const sum = (rows: LedgerRow[], types: LedgerRow["type"][]) => rows.filter((r) => types.includes(r.type)).reduce((a, r) => a + r.amountPkr, 0);
  const balancePkr = ledgerRows.reduce((a, r) => a + r.amountPkr, 0);
  const requestedPkr = payoutRows.filter((p) => p.status === "pending" || p.status === "processing").reduce((a, p) => a + p.amountPkr, 0);
  const a = account.data as { method: PayoutMethod; account_title: string; account_number: string; bank_name: string | null } | null;
  const normalizedAccount: PayoutAccount | null = a
    ? a.method === "raast" && a.bank_name === "NayaPay"
      ? { method: "nayapay", accountTitle: a.account_title, accountNumber: a.account_number, bankName: null }
      : { method: a.method, accountTitle: a.account_title, accountNumber: a.account_number, bankName: a.bank_name }
    : null;

  return {
    balancePkr,
    requestedPkr,
    availablePkr: Math.max(0, balancePkr - requestedPkr),
    awaitingPkr: ((open.data ?? []) as { talent_earnings_pkr: number }[]).reduce((s, b) => s + b.talent_earnings_pkr, 0),
    lifetimeEarnedPkr: sum(ledgerRows, ["earning", "reversal"]),
    tipsCollectedPkr,
    paidOutPkr: -sum(ledgerRows, ["payout"]),
    account: normalizedAccount,
    ledger: ledgerRows.slice(0, 50),
    payouts: payoutRows,
  };
}

// ---------------------------------------------------------------------------
// Reviews, samples, support
// ---------------------------------------------------------------------------

export type StudioReview = {
  id: string;
  rating: number;
  body: string | null;
  reply: string | null;
  repliedAt: string | null;
  createdAt: string;
  reviewer: string;
  occasion: string | null;
};

export async function getMyReviews(talentId: string): Promise<StudioReview[]> {
  await connection();
  if (isPreviewTalentId(talentId)) return [
    { id: "r1", rating: 5, body: "Made my sister's birthday! She cried happy tears.", reply: "So glad she loved it!", repliedAt: new Date(Date.now()-86400000*2).toISOString(), createdAt: new Date(Date.now()-86400000*5).toISOString(), reviewer: "Ayesha", occasion: "Birthday" },
    { id: "r2", rating: 5, body: "Perfect pep talk before my exams. Exactly what I needed.", reply: null, repliedAt: null, createdAt: new Date(Date.now()-86400000*12).toISOString(), reviewer: "Hamza", occasion: "Pep talk" },
    { id: "r3", rating: 4, body: "Great video, delivered on time. Would book again.", reply: null, repliedAt: null, createdAt: new Date(Date.now()-86400000*20).toISOString(), reviewer: "Sara", occasion: "Anniversary" },
  ];
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("reviews")
    .select("id, rating, body, reply, replied_at, created_at, is_published, bookings(from_name, occasions(label))")
    .eq("talent_id", talentId)
    .eq("is_published", true)
    .order("created_at", { ascending: false })
    .limit(100);
  if (error) console.error("getMyReviews failed", error);
  return ((data ?? []) as unknown as {
    id: string;
    rating: number;
    body: string | null;
    reply: string | null;
    replied_at: string | null;
    created_at: string;
    bookings: { from_name: string | null; occasions: { label: string } | null } | null;
  }[]).map((r) => ({
    id: r.id,
    rating: r.rating,
    body: r.body,
    reply: r.reply,
    repliedAt: r.replied_at,
    createdAt: r.created_at,
    reviewer: r.bookings?.from_name || "A fan",
    occasion: r.bookings?.occasions?.label ?? null,
  }));
}

export type StudioSample = { id: string; caption: string | null; path: string; url: string | null };

export async function getMySamples(talentId: string): Promise<StudioSample[]> {
  if (isPreviewTalentId(talentId)) return [
    { id: "s1", caption: "Birthday shout-out", path: "", url: "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4" },
  ];
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("talent_samples")
    .select("id, caption, storage_path")
    .eq("talent_id", talentId)
    .order("sort_order")
    .order("created_at");
  if (error) console.error("getMySamples failed", error);
  return ((data ?? []) as { id: string; caption: string | null; storage_path: string }[]).map((r) => ({
    id: r.id,
    caption: r.caption,
    path: r.storage_path,
    url: publicFileUrl("samples", r.storage_path),
  }));
}

export type StudioTicket = { id: string; subject: string; status: "open" | "pending" | "resolved" | "closed"; createdAt: string };

export async function getMyTickets(userId: string): Promise<StudioTicket[]> {
  await connection();
  if (userId === previewTalent.userId) return [
    { id: "t1", subject: "Payout timeline question", status: "resolved", createdAt: new Date(Date.now()-86400000*8).toISOString() },
  ];
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("support_tickets")
    .select("id, subject, status, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(20);
  if (error) console.error("getMyTickets failed", error);
  return ((data ?? []) as { id: string; subject: string; status: StudioTicket["status"]; created_at: string }[]).map((t) => ({
    id: t.id,
    subject: t.subject,
    status: t.status,
    createdAt: t.created_at,
  }));
}

export type StudioCoupon = {
  id: string;
  code: string;
  discountPct: number;
  maxUses: number | null;
  usedCount: number;
  expiresAt: string | null;
  active: boolean;
  createdAt: string;
};

export async function getMyCoupons(talentId: string): Promise<StudioCoupon[]> {
  await connection();
  if (isPreviewTalentId(talentId)) return [
    { id: "c1", code: "ARYAN10", discountPct: 10, maxUses: 50, usedCount: 12, expiresAt: new Date(Date.now()+86400000*30).toISOString(), active: true, createdAt: new Date(Date.now()-86400000*10).toISOString() },
  ];
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("talent_coupons")
    .select("id, code, discount_pct, max_uses, used_count, expires_at, active, created_at")
    .eq("talent_id", talentId)
    .order("created_at", { ascending: false });

  if (!error) {
    return ((data ?? []) as {
      id: string;
      code: string;
      discount_pct: number;
      max_uses: number | null;
      used_count: number;
      expires_at: string | null;
      active: boolean;
      created_at: string;
    }[]).map((c) => ({
      id: c.id,
      code: c.code,
      discountPct: c.discount_pct,
      maxUses: c.max_uses,
      usedCount: c.used_count,
      expiresAt: c.expires_at,
      active: c.active,
      createdAt: c.created_at,
    }));
  }

  // Fallback to talents.social_links.coupons if talent_coupons table is not yet migrated.
  const { data: talentRow } = await supabase.from("talents").select("social_links").eq("id", talentId).maybeSingle();
  const raw = (talentRow?.social_links as { coupons?: StudioCoupon[] } | null)?.coupons;
  return Array.isArray(raw) ? raw : [];
}
