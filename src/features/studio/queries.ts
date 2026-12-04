import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { requireUser } from "@/features/auth/queries";
import { createClient } from "@/lib/supabase/server";
import { publicFileUrl } from "@/lib/supabase/storage";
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
    instagram: row.social_links?.instagram ?? null,
    youtube: row.social_links?.youtube ?? null,
    tiktok: row.social_links?.tiktok ?? null,
    categoryId: primary?.category_id ?? null,
    extraCategoryIds: row.talent_categories.filter((c) => c !== primary).map((c) => c.category_id),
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
  const supabase = await createClient();
  const startOfMonth = new Date();
  startOfMonth.setDate(1);
  startOfMonth.setHours(0, 0, 0, 0);

  const dueBefore = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
  const [newRequests, dueSoon, earnings, tipsCollectedPkr] = await Promise.all([
    supabase.from("bookings").select("*", { count: "exact", head: true }).eq("talent_id", talentId).eq("status", "paid"),
    supabase.from("bookings").select("*", { count: "exact", head: true }).eq("talent_id", talentId).in("status", ["accepted", "in_progress"]).lte("due_at", dueBefore),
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
  | "pending_payment" | "paid" | "accepted" | "in_progress" | "delivered" | "completed"
  | "declined" | "expired" | "cancelled" | "refunded" | "disputed";

export const REQUEST_TABS = {
  new: { label: "New", statuses: ["paid"] },
  active: { label: "To deliver", statuses: ["accepted", "in_progress"] },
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

/** The creator's bookings in the given statuses. Most urgent deadline first for open work. */
export async function getMyBookings(
  talentId: string,
  statuses: readonly BookingStatus[],
  { withVideos = false }: { withVideos?: boolean } = {},
): Promise<StudioBooking[]> {
  const supabase = await createClient();
  const open = statuses.some((s) => s === "paid" || s === "accepted" || s === "in_progress");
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
  const supabase = await createClient();
  const tabs = Object.keys(REQUEST_TABS) as RequestTab[];
  // One cheap head-only count per tab, in parallel, instead of downloading every booking row.
  const results = await Promise.all(
    tabs.map((t) =>
      supabase.from("bookings").select("*", { count: "exact", head: true }).eq("talent_id", talentId).in("status", [...REQUEST_TABS[t].statuses]),
    ),
  );
  const counts = { new: 0, active: 0, done: 0, rejected: 0, closed: 0 } as Record<RequestTab, number>;
  results.forEach((r, i) => {
    if (r.error) console.error("getRequestCounts failed", r.error);
    counts[tabs[i]] = r.count ?? 0;
  });
  return counts;
}

/** New-request count for the sidebar badge. */
export async function getNewRequestCount(talentId: string): Promise<number> {
  const supabase = await createClient();
  const { count } = await supabase.from("bookings").select("*", { count: "exact", head: true }).eq("talent_id", talentId).eq("status", "paid");
  return count ?? 0;
}

const DAY_MS = 24 * 60 * 60 * 1000;
const dayKey = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: "Asia/Karachi" });

/** Daily earnings (PKR) and new requests for the last `days` days, oldest first. Powers the charts. */
export async function getStudioTrends(talentId: string, days = 30) {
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
  const supabase = await createClient();
  const [ledger, payouts, open, account, tipsCollectedPkr] = await Promise.all([
    supabase.from("ledger_entries").select("id, entry_type, amount_pkr, description, created_at").eq("talent_id", talentId).order("created_at", { ascending: false }).order("id", { ascending: false }),
    supabase.from("payouts").select("id, amount_pkr, status, method, destination, reference, created_at, paid_at").eq("talent_id", talentId).order("created_at", { ascending: false }).limit(50),
    supabase.from("bookings").select("talent_earnings_pkr").eq("talent_id", talentId).in("status", ["accepted", "in_progress", "delivered", "disputed"]),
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
