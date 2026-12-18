import "server-only";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { getCurrentUser, requireUser, type CurrentUser } from "@/features/auth/queries";
import type { BookingStatus, PayoutMethod } from "@/features/studio/queries";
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
  openTickets: number;
  pendingPayouts: number;
  signupsByDay: { date: string; count: number }[];
};

export async function getOverviewStats(): Promise<OverviewStats> {
  await connection();
  const supabase = await createClient();
  const now = Date.now();
  const since30 = new Date(now - (SIGNUP_DAYS - 1) * DAY);
  since30.setHours(0, 0, 0, 0);
  const since7 = new Date(now - 7 * DAY).toISOString();

  const countOf = (table: string) => supabase.from(table).select("*", { count: "exact", head: true });

  const [users, users7, talentCounts, bookings, payments, recentSignups, openTickets, pendingPayouts] = await Promise.all([
    countOf("profiles"),
    countOf("profiles").gte("created_at", since7),
    getTalentCounts(),
    countOf("bookings"),
    supabase.from("payments").select("amount_pkr, kind").eq("status", "succeeded"),
    supabase.from("profiles").select("created_at").gte("created_at", since30.toISOString()),
    supabase.from("support_tickets").select("*", { count: "exact", head: true }).in("status", ["open", "pending"]),
    supabase.from("payouts").select("*", { count: "exact", head: true }).in("status", ["pending", "processing"]),
  ]);
  logErrors("getOverviewStats", { users, users7, bookings, payments, recentSignups, openTickets, pendingPayouts });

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
    openTickets: openTickets.count ?? 0,
    pendingPayouts: pendingPayouts.count ?? 0,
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

/** Supabase returns errors instead of throwing; surface them in the server logs (Railway → Logs). */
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
  isVerified: boolean;
  isFeatured: boolean;
  acceptingRequests: boolean;
  feePctOverride: number | null;
  bookingsCount: number;
  profileViews: number;
  postsShared: number;
  earningsPkr: number;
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
  is_verified: boolean;
  is_featured: boolean;
  accepting_requests: boolean;
  platform_fee_pct_override: number | string | null;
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
      "id, slug, display_name, headline, status, is_verified, is_featured, accepting_requests, platform_fee_pct_override, social_links, created_at, profiles!talents_user_id_fkey(email, full_name), talent_categories(is_primary, categories(name))",
    )
    .order("created_at", { ascending: status === "pending_review" }) // oldest pending first
    .limit(200);
  if (status !== "all") query = query.eq("status", status);

  const [{ data, error }, bookingsRes, viewsRes, sharesRes] = await Promise.all([
    query,
    supabase.from("bookings").select("talent_id, status, talent_earnings_pkr"),
    supabase.from("talent_profile_views").select("talent_id"),
    supabase.from("talent_post_shares").select("talent_id"),
  ]);
  logErrors("getTalents", { bookingsRes, viewsRes, sharesRes });
  if (error) {
    // Throw rather than showing a misleading "No applications waiting".
    console.error("getTalents failed", error);
    throw new Error(`Couldn't load creator applications: ${error.message}`);
  }

  const statsByTalent = new Map<string, { bookings: number; earnings: number }>();
  for (const b of (bookingsRes.data ?? []) as { talent_id: string; status: BookingStatus; talent_earnings_pkr: number }[]) {
    const entry = statsByTalent.get(b.talent_id) ?? { bookings: 0, earnings: 0 };
    entry.bookings += 1;
    if (b.status === "completed") entry.earnings += b.talent_earnings_pkr;
    statsByTalent.set(b.talent_id, entry);
  }

  const countByTalent = (rows: { talent_id: string }[] | null) => {
    const counts = new Map<string, number>();
    for (const row of rows ?? []) counts.set(row.talent_id, (counts.get(row.talent_id) ?? 0) + 1);
    return counts;
  };
  const viewsByTalent = countByTalent(viewsRes.data as { talent_id: string }[] | null);
  const sharesByTalent = countByTalent(sharesRes.data as { talent_id: string }[] | null);

  return ((data ?? []) as unknown as TalentRow[]).map((t) => {
    const primary = t.talent_categories.find((c) => c.is_primary) ?? t.talent_categories[0];
    const stats = statsByTalent.get(t.id) ?? { bookings: 0, earnings: 0 };
    return {
      id: t.id,
      slug: t.slug,
      displayName: t.display_name,
      headline: t.headline,
      status: t.status,
      isVerified: t.is_verified,
      isFeatured: t.is_featured,
      acceptingRequests: t.accepting_requests,
      feePctOverride: t.platform_fee_pct_override === null ? null : Number(t.platform_fee_pct_override),
      bookingsCount: stats.bookings,
      profileViews: viewsByTalent.get(t.id) ?? 0,
      postsShared: sharesByTalent.get(t.id) ?? 0,
      earningsPkr: stats.earnings,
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

// ---------------------------------------------------------------------------
// Bookings & orders management
// ---------------------------------------------------------------------------

export const ADMIN_BOOKING_FILTERS = [
  "all",
  "paid",
  "active",
  "delivered",
  "completed",
  "declined",
  "overdue",
  "closed",
] as const;
export type AdminBookingFilter = (typeof ADMIN_BOOKING_FILTERS)[number];

export type AdminBookingEvent = {
  id: number;
  type: string;
  fromStatus: BookingStatus | null;
  toStatus: BookingStatus | null;
  isInternal: boolean;
  note: string | null;
  createdAt: string;
};

export type AdminBooking = {
  id: string;
  refCode: string;
  status: BookingStatus;
  isUrgent: boolean;
  serviceTitle: string;
  recipientName: string;
  fromName: string | null;
  occasionLabel: string;
  instructions: string;
  totalPkr: number;
  subtotalPkr: number;
  customerFeePkr: number;
  platformFeePct: number;
  platformFeePkr: number;
  talentEarningsPkr: number;
  dueAt: string | null;
  paidAt: string | null;
  deliveredAt: string | null;
  completedAt: string | null;
  closedAt: string | null;
  declineReason: string | null;
  createdAt: string;
  isOverdue: boolean;
  customerName: string | null;
  customerEmail: string | null;
  talentId: string;
  talentName: string;
  talentSlug: string;
  videoUrl: string | null;
  events: AdminBookingEvent[];
};

type AdminBookingRow = {
  id: string;
  ref_code: string;
  status: BookingStatus;
  is_urgent: boolean;
  service_title: string;
  recipient_name: string;
  from_name: string | null;
  occasion: string;
  instructions: string;
  total_pkr: number;
  subtotal_pkr: number;
  customer_fee_pkr: number;
  platform_fee_pct: number | string;
  platform_fee_pkr: number;
  talent_earnings_pkr: number;
  due_at: string | null;
  paid_at: string | null;
  delivered_at: string | null;
  completed_at: string | null;
  closed_at: string | null;
  decline_reason: string | null;
  created_at: string;
  profiles: { full_name: string | null; email: string | null } | null;
  talents: { id: string; display_name: string; slug: string } | null;
  occasions: { label: string } | null;
  deliveries: { storage_path: string; is_current: boolean }[];
  booking_events: {
    id: number;
    type: string;
    from_status: BookingStatus | null;
    to_status: BookingStatus | null;
    is_internal: boolean;
    data: { note?: string } | null;
    created_at: string;
  }[];
};

const OPEN_DEADLINE_STATUSES = new Set<BookingStatus>(["paid", "accepted", "in_progress"]);

function matchesBookingFilter(b: AdminBooking, filter: AdminBookingFilter): boolean {
  if (filter === "all") return true;
  if (filter === "paid") return b.status === "paid";
  if (filter === "active") return b.status === "accepted" || b.status === "in_progress";
  if (filter === "delivered") return b.status === "delivered";
  if (filter === "completed") return b.status === "completed";
  if (filter === "declined") return b.status === "declined";
  if (filter === "overdue") return b.isOverdue;
  return b.status === "cancelled" || b.status === "expired" || b.status === "refunded" || b.status === "disputed";
}

export async function getAdminBookings(filter: AdminBookingFilter, q?: string) {
  await connection();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("bookings")
    .select(
      "id, ref_code, status, is_urgent, service_title, recipient_name, from_name, occasion, instructions, total_pkr, subtotal_pkr, customer_fee_pkr, platform_fee_pct, platform_fee_pkr, talent_earnings_pkr, due_at, paid_at, delivered_at, completed_at, closed_at, decline_reason, created_at, profiles!bookings_customer_id_fkey(full_name, email), talents(id, display_name, slug), occasions(label), deliveries(storage_path, is_current), booking_events(id, type, from_status, to_status, is_internal, data, created_at)",
    )
    .order("created_at", { ascending: false })
    .limit(200);

  if (error) {
    console.error("getAdminBookings failed", error);
    throw new Error(`Couldn't load bookings: ${error.message}`);
  }

  const nowMs = Date.now();
  const rows = (data ?? []) as unknown as AdminBookingRow[];

  const mapped: AdminBooking[] = await Promise.all(
    rows.map(async (r) => {
      const currentDelivery = r.deliveries.find((d) => d.is_current);
      let videoUrl: string | null = null;
      if (currentDelivery) {
        const signed = await supabase.storage.from("deliveries").createSignedUrl(currentDelivery.storage_path, 3600);
        videoUrl = signed.data?.signedUrl ?? null;
      }

      const isOverdue = Boolean(r.due_at && OPEN_DEADLINE_STATUSES.has(r.status) && new Date(r.due_at).getTime() < nowMs);
      return {
        id: r.id,
        refCode: r.ref_code,
        status: r.status,
        isUrgent: r.is_urgent,
        serviceTitle: r.service_title,
        recipientName: r.recipient_name,
        fromName: r.from_name,
        occasionLabel: r.occasions?.label ?? r.occasion,
        instructions: r.instructions,
        totalPkr: r.total_pkr,
        subtotalPkr: r.subtotal_pkr,
        customerFeePkr: r.customer_fee_pkr,
        platformFeePct: Number(r.platform_fee_pct),
        platformFeePkr: r.platform_fee_pkr,
        talentEarningsPkr: r.talent_earnings_pkr,
        dueAt: r.due_at,
        paidAt: r.paid_at,
        deliveredAt: r.delivered_at,
        completedAt: r.completed_at,
        closedAt: r.closed_at,
        declineReason: r.decline_reason,
        createdAt: r.created_at,
        isOverdue,
        customerName: r.profiles?.full_name ?? null,
        customerEmail: r.profiles?.email ?? null,
        talentId: r.talents?.id ?? "",
        talentName: r.talents?.display_name ?? "Creator",
        talentSlug: r.talents?.slug ?? "",
        videoUrl,
        events: [...r.booking_events]
          .sort((a, b) => a.created_at.localeCompare(b.created_at))
          .map((e) => ({
            id: e.id,
            type: e.type,
            fromStatus: e.from_status,
            toStatus: e.to_status,
            isInternal: e.is_internal,
            note: e.data?.note ?? null,
            createdAt: e.created_at,
          })),
      };
    }),
  );

  const counts = Object.fromEntries(ADMIN_BOOKING_FILTERS.map((f) => [f, 0])) as Record<AdminBookingFilter, number>;
  for (const b of mapped) {
    for (const f of ADMIN_BOOKING_FILTERS) {
      if (matchesBookingFilter(b, f)) counts[f] += 1;
    }
  }

  const needle = (q ?? "").trim().toLowerCase();
  const filtered = mapped.filter((b) => {
    if (!matchesBookingFilter(b, filter)) return false;
    if (!needle) return true;
    return (
      b.refCode.toLowerCase().includes(needle) ||
      b.recipientName.toLowerCase().includes(needle) ||
      b.talentName.toLowerCase().includes(needle) ||
      (b.customerName ?? "").toLowerCase().includes(needle) ||
      (b.customerEmail ?? "").toLowerCase().includes(needle)
    );
  });

  return { bookings: filtered, counts };
}

// ---------------------------------------------------------------------------
// Payments & payouts
// ---------------------------------------------------------------------------

export type AdminPayoutItem = {
  id: string;
  talentId: string;
  talentName: string;
  talentSlug: string;
  amountPkr: number;
  status: "pending" | "processing" | "paid" | "failed" | "cancelled";
  method: string | null;
  destination: string | null;
  reference: string | null;
  notes: string | null;
  paidAt: string | null;
  createdAt: string;
  account: {
    method: PayoutMethod;
    accountTitle: string;
    accountNumber: string;
    bankName: string | null;
  } | null;
};

export type AdminPaymentItem = {
  id: string;
  bookingId: string;
  refCode: string;
  kind: "charge" | "refund";
  provider: string;
  method: string | null;
  providerRef: string | null;
  amountPkr: number;
  status: string;
  createdAt: string;
};

export async function getAdminPaymentsAndPayouts() {
  const supabase = await createClient();
  const [bookingsRes, paymentsRes, payoutsRes, accountsRes] = await Promise.all([
    supabase.from("bookings").select("status, total_pkr, platform_fee_pkr, talent_earnings_pkr, customer_fee_pkr, paid_at"),
    supabase
      .from("payments")
      .select("id, booking_id, kind, provider, method, provider_ref, amount_pkr, status, created_at, bookings(ref_code)")
      .order("created_at", { ascending: false })
      .limit(100),
    supabase
      .from("payouts")
      .select("id, talent_id, amount_pkr, status, method, destination, reference, notes, paid_at, created_at, talents(display_name, slug)")
      .order("created_at", { ascending: false })
      .limit(100),
    supabase.from("payout_accounts").select("talent_id, method, account_title, account_number, bank_name"),
  ]);

  logErrors("getAdminPaymentsAndPayouts", { bookingsRes, paymentsRes, payoutsRes, accountsRes });

  let gmvPkr = 0;
  let commissionPkr = 0;
  let creatorEarningsPkr = 0;
  let serviceFeesPkr = 0;
  for (const b of (bookingsRes.data ?? []) as {
    status: BookingStatus;
    total_pkr: number;
    platform_fee_pkr: number;
    talent_earnings_pkr: number;
    customer_fee_pkr: number;
    paid_at: string | null;
  }[]) {
    // The service fee is kept even when the order is later refunded, so count every paid order.
    if (b.paid_at) serviceFeesPkr += b.customer_fee_pkr ?? 0;
    if (["paid", "accepted", "in_progress", "delivered", "completed", "disputed"].includes(b.status)) {
      gmvPkr += b.total_pkr;
    }
    if (b.status === "completed") {
      commissionPkr += b.platform_fee_pkr;
      creatorEarningsPkr += b.talent_earnings_pkr;
    }
  }

  const payments: AdminPaymentItem[] = (
    (paymentsRes.data ?? []) as unknown as {
      id: string;
      booking_id: string;
      kind: "charge" | "refund";
      provider: string;
      method: string | null;
      provider_ref: string | null;
      amount_pkr: number;
      status: string;
      created_at: string;
      bookings: { ref_code: string } | null;
    }[]
  ).map((p) => ({
    id: p.id,
    bookingId: p.booking_id,
    refCode: p.bookings?.ref_code ?? "–",
    kind: p.kind,
    provider: p.provider,
    method: p.method,
    providerRef: p.provider_ref,
    amountPkr: p.amount_pkr,
    status: p.status,
    createdAt: p.created_at,
  }));

  const refundsPkr = payments
    .filter((p) => p.kind === "refund" && p.status === "succeeded")
    .reduce((sum, p) => sum + p.amountPkr, 0);

  const accountByTalent = new Map<
    string,
    { method: PayoutMethod; accountTitle: string; accountNumber: string; bankName: string | null }
  >();
  for (const a of (accountsRes.data ?? []) as {
    talent_id: string;
    method: PayoutMethod;
    account_title: string;
    account_number: string;
    bank_name: string | null;
  }[]) {
    const isNayaPay = a.method === "raast" && a.bank_name === "NayaPay";
    accountByTalent.set(a.talent_id, {
      method: isNayaPay ? "nayapay" : a.method,
      accountTitle: a.account_title,
      accountNumber: a.account_number,
      bankName: isNayaPay ? null : a.bank_name,
    });
  }

  const payouts: AdminPayoutItem[] = (
    (payoutsRes.data ?? []) as unknown as {
      id: string;
      talent_id: string;
      amount_pkr: number;
      status: AdminPayoutItem["status"];
      method: string | null;
      destination: string | null;
      reference: string | null;
      notes: string | null;
      paid_at: string | null;
      created_at: string;
      talents: { display_name: string; slug: string } | null;
    }[]
  ).map((p) => ({
    id: p.id,
    talentId: p.talent_id,
    talentName: p.talents?.display_name ?? "Creator",
    talentSlug: p.talents?.slug ?? "",
    amountPkr: p.amount_pkr,
    status: p.status,
    method: p.method,
    destination: p.destination,
    reference: p.reference,
    notes: p.notes,
    paidAt: p.paid_at,
    createdAt: p.created_at,
    account: accountByTalent.get(p.talent_id) ?? null,
  }));

  const pendingPayoutsPkr = payouts
    .filter((p) => p.status === "pending" || p.status === "processing")
    .reduce((sum, p) => sum + p.amountPkr, 0);
  const paidOutPkr = payouts.filter((p) => p.status === "paid").reduce((sum, p) => sum + p.amountPkr, 0);

  return {
    summary: { gmvPkr, commissionPkr, serviceFeesPkr, creatorEarningsPkr, pendingPayoutsPkr, paidOutPkr, refundsPkr },
    payouts,
    payments,
  };
}

// ---------------------------------------------------------------------------
// Support & Disputes
// ---------------------------------------------------------------------------

export type AdminTicket = {
  id: string;
  subject: string;
  body: string;
  status: "open" | "pending" | "resolved" | "closed";
  priority: "low" | "normal" | "high" | "urgent";
  createdAt: string;
  updatedAt: string;
  userName: string | null;
  userEmail: string | null;
  userRole: string | null;
  bookingRef: string | null;
};

export async function getAdminSupportData() {
  const supabase = await createClient();
  const [ticketsRes, disputes] = await Promise.all([
    supabase
      .from("support_tickets")
      .select(
        "id, subject, body, status, priority, created_at, updated_at, profiles!support_tickets_user_id_fkey(full_name, email, role), bookings(ref_code)",
      )
      .order("created_at", { ascending: false })
      .limit(100),
    getAdminBookings("closed").then((res) => res.bookings.filter((b) => b.status === "disputed")),
  ]);
  if (ticketsRes.error) console.error("getAdminSupportData failed", ticketsRes.error);

  const tickets: AdminTicket[] = (
    (ticketsRes.data ?? []) as unknown as {
      id: string;
      subject: string;
      body: string;
      status: AdminTicket["status"];
      priority: AdminTicket["priority"];
      created_at: string;
      updated_at: string;
      profiles: { full_name: string | null; email: string | null; role: string | null } | null;
      bookings: { ref_code: string } | null;
    }[]
  ).map((t) => ({
    id: t.id,
    subject: t.subject,
    body: t.body,
    status: t.status,
    priority: t.priority,
    createdAt: t.created_at,
    updatedAt: t.updated_at,
    userName: t.profiles?.full_name ?? null,
    userEmail: t.profiles?.email ?? null,
    userRole: t.profiles?.role ?? null,
    bookingRef: t.bookings?.ref_code ?? null,
  }));

  return { tickets, disputes };
}

// ---------------------------------------------------------------------------
// Categories & Platform settings
// ---------------------------------------------------------------------------

export type AdminCategory = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  icon: string | null;
  sortOrder: number;
  active: boolean;
  createdAt: string;
};

export async function getAdminCategories(): Promise<AdminCategory[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("categories")
    .select("id, slug, name, description, icon, sort_order, active, created_at")
    .order("sort_order")
    .order("name");
  if (error) console.error("getAdminCategories failed", error);
  return ((data ?? []) as {
    id: string;
    slug: string;
    name: string;
    description: string | null;
    icon: string | null;
    sort_order: number;
    active: boolean;
    created_at: string;
  }[]).map((c) => ({
    id: c.id,
    slug: c.slug,
    name: c.name,
    description: c.description,
    icon: c.icon,
    sortOrder: c.sort_order,
    active: c.active,
    createdAt: c.created_at,
  }));
}

export type PlatformSettings = {
  platformFeePct: number;
  autoCompleteHours: number;
  disputeWindowHours: number;
  testPaymentsEnabled: boolean;
  serviceFeePct: number;
  topupFeePct: number;
  topupFeeFixedPkr: number;
  minTopupPkr: number;
  maxTopupPkr: number;
  updatedAt: string | null;
};

export async function getPlatformSettings(): Promise<PlatformSettings> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("platform_settings")
    .select(
      "platform_fee_pct, auto_complete_hours, dispute_window_hours, test_payments_enabled, service_fee_pct, topup_fee_pct, topup_fee_fixed_pkr, min_topup_pkr, max_topup_pkr, updated_at",
    )
    .maybeSingle();
  if (error) console.error("getPlatformSettings failed", error);
  if (!data) {
    return {
      platformFeePct: 20,
      autoCompleteHours: 72,
      disputeWindowHours: 72,
      testPaymentsEnabled: true,
      serviceFeePct: 0,
      topupFeePct: 2.9,
      topupFeeFixedPkr: 30,
      minTopupPkr: 500,
      maxTopupPkr: 100000,
      updatedAt: null,
    };
  }
  return {
    platformFeePct: Number(data.platform_fee_pct),
    autoCompleteHours: data.auto_complete_hours,
    disputeWindowHours: data.dispute_window_hours,
    testPaymentsEnabled: Boolean(data.test_payments_enabled),
    serviceFeePct: Number(data.service_fee_pct ?? 0),
    topupFeePct: Number(data.topup_fee_pct ?? 2.9),
    topupFeeFixedPkr: Number(data.topup_fee_fixed_pkr ?? 30),
    minTopupPkr: Number(data.min_topup_pkr ?? 500),
    maxTopupPkr: Number(data.max_topup_pkr ?? 100000),
    updatedAt: data.updated_at,
  };
}

// ---------------------------------------------------------------------------
// Wallets & top-ups
// ---------------------------------------------------------------------------

type ProfileRef = { full_name: string | null; email: string | null } | null;
const one = <T,>(v: T | T[] | null): T | null => (Array.isArray(v) ? (v[0] ?? null) : v);

export type AdminWalletRow = {
  customerId: string;
  name: string | null;
  email: string | null;
  balancePkr: number;
  updatedAt: string;
};

export type AdminTopupRow = {
  id: string;
  customerName: string | null;
  customerEmail: string | null;
  creditPkr: number;
  feePkr: number;
  chargedPkr: number;
  provider: string;
  tracker: string | null;
  status: "initiated" | "succeeded" | "failed" | "expired";
  createdAt: string;
};

export type AdminWebhookIssue = {
  id: number;
  type: string;
  tracker: string | null;
  error: string;
  receivedAt: string;
};

export async function getAdminWallets() {
  const supabase = await createClient();
  const [walletsRes, topupsRes, issuesRes] = await Promise.all([
    supabase
      .from("wallets")
      .select("customer_id, balance_pkr, updated_at, profiles(full_name, email)")
      .order("balance_pkr", { ascending: false })
      .limit(200),
    supabase
      .from("wallet_topups")
      .select("id, credit_pkr, fee_pkr, charged_pkr, provider, tracker, status, created_at, profiles(full_name, email)")
      .order("created_at", { ascending: false })
      .limit(100),
    supabase
      .from("payment_webhook_events")
      .select("id, type, tracker, error, received_at")
      .not("error", "is", null)
      .order("received_at", { ascending: false })
      .limit(20),
  ]);
  logErrors("getAdminWallets", { walletsRes, topupsRes, issuesRes });

  const wallets: AdminWalletRow[] = (walletsRes.data ?? []).map((w) => {
    const p = one(w.profiles as ProfileRef | ProfileRef[]);
    return {
      customerId: w.customer_id as string,
      name: p?.full_name ?? null,
      email: p?.email ?? null,
      balancePkr: Number(w.balance_pkr),
      updatedAt: w.updated_at as string,
    };
  });

  const topups: AdminTopupRow[] = (topupsRes.data ?? []).map((t) => {
    const p = one(t.profiles as ProfileRef | ProfileRef[]);
    return {
      id: t.id as string,
      customerName: p?.full_name ?? null,
      customerEmail: p?.email ?? null,
      creditPkr: Number(t.credit_pkr),
      feePkr: Number(t.fee_pkr),
      chargedPkr: Number(t.charged_pkr),
      provider: t.provider as string,
      tracker: (t.tracker as string | null) ?? null,
      status: t.status as AdminTopupRow["status"],
      createdAt: t.created_at as string,
    };
  });

  const issues: AdminWebhookIssue[] = (issuesRes.data ?? []).map((e) => ({
    id: e.id as number,
    type: e.type as string,
    tracker: (e.tracker as string | null) ?? null,
    error: e.error as string,
    receivedAt: e.received_at as string,
  }));

  const succeeded = topups.filter((t) => t.status === "succeeded");
  return {
    summary: {
      totalBalancePkr: wallets.reduce((sum, w) => sum + w.balancePkr, 0),
      walletCount: wallets.length,
      // Over the last 100 top-ups shown below.
      toppedUpPkr: succeeded.reduce((sum, t) => sum + t.creditPkr, 0),
      processingFeesPkr: succeeded.reduce((sum, t) => sum + t.feePkr, 0),
    },
    wallets,
    topups,
    issues,
  };
}

export type AdminRecommendation = {
  id: string;
  creatorName: string;
  categorySlug: string | null;
  socialHandle: string | null;
  reason: string | null;
  recommenderName: string | null;
  recommenderEmail: string | null;
  status: "new" | "reviewing" | "invited" | "joined" | "dismissed";
  adminNotes: string | null;
  createdAt: string;
};

export async function getAdminRecommendations(): Promise<{
  recommendations: AdminRecommendation[];
  missingTable: boolean;
}> {
  await connection();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("creator_recommendations")
    .select(
      "id, creator_name, category_slug, social_handle, reason, recommender_name, recommender_email, status, admin_notes, created_at",
    )
    .order("created_at", { ascending: false })
    .limit(200);

  if (error) {
    if (error.code === "42P01" || error.code === "PGRST205") {
      return { recommendations: [], missingTable: true };
    }
    console.error("getAdminRecommendations failed", error);
    return { recommendations: [], missingTable: false };
  }

  return {
    missingTable: false,
    recommendations: ((data ?? []) as {
      id: string;
      creator_name: string;
      category_slug: string | null;
      social_handle: string | null;
      reason: string | null;
      recommender_name: string | null;
      recommender_email: string | null;
      status: AdminRecommendation["status"];
      admin_notes: string | null;
      created_at: string;
    }[]).map((r) => ({
      id: r.id,
      creatorName: r.creator_name,
      categorySlug: r.category_slug,
      socialHandle: r.social_handle,
      reason: r.reason,
      recommenderName: r.recommender_name,
      recommenderEmail: r.recommender_email,
      status: r.status,
      adminNotes: r.admin_notes,
      createdAt: r.created_at,
    })),
  };
}
