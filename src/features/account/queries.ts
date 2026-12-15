import "server-only";
import { cache } from "react";
import { connection } from "next/server";
import { requireUserId, getAuthUserId, requireUser } from "@/features/auth/queries";
import { getMyFavoriteTalents } from "@/features/favorites/queries";
import { getMyOrdersBundle, type OrderSummary } from "@/features/orders/queries";
import type { BookingStatus } from "@/features/studio/queries";
import { getMyWallet } from "@/features/wallet/queries";
import { createClient } from "@/lib/supabase/server";

export const ON_THE_WAY_STATUSES: BookingStatus[] = ["pending_payment", "paid", "accepted", "in_progress"];
export const CLOSED_STATUSES: BookingStatus[] = ["declined", "expired", "cancelled", "refunded", "disputed"];
/** Orders whose money actually went to a creator (refunds and unpaid orders don't count as spend). */
const SPENT_STATUSES = new Set<BookingStatus>(["paid", "accepted", "in_progress", "delivered", "completed", "disputed"]);

const TZ = "Asia/Karachi";
const monthKey = (iso: string) => new Date(iso).toLocaleDateString("en-CA", { year: "numeric", month: "2-digit", timeZone: TZ });

/** Delivered videos the customer hasn't confirmed yet. Powers the sidebar badge (deduped per request). */
export const getReadyToWatchCount = cache(async (): Promise<number> => {
  await connection();
  const userId = await getAuthUserId();
  if (!userId) return 0;
  const supabase = await createClient();
  const { count } = await supabase
    .from("bookings")
    .select("id", { count: "exact", head: true })
    .eq("customer_id", userId)
    .eq("status", "delivered");
  return count ?? 0;
});

export async function getAccountOverview() {
  await connection();
  const userId = await requireUserId("/account");
  const userPromise = requireUser("/account"); // shares the navbar's cached lookup; runs alongside the queries below
  const supabase = await createClient();

  const [user, { placedOrders }, wallet, favourites, profileRes, ticketsRes] = await Promise.all([
    userPromise,
    getMyOrdersBundle(),
    getMyWallet(),
    getMyFavoriteTalents(),
    supabase.from("profiles").select("created_at").eq("id", userId).maybeSingle(),
    supabase
      .from("support_tickets")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .in("status", ["open", "pending"]),
  ]);

  const onTheWay = placedOrders.filter((o) => ON_THE_WAY_STATUSES.includes(o.status));
  const ready = placedOrders.filter((o) => o.status === "delivered");
  const toReview = placedOrders.filter((o) => o.status === "completed" && !o.hasReview);
  const unpaid = placedOrders.filter((o) => o.status === "pending_payment");

  const spent = placedOrders.filter((o) => SPENT_STATUSES.has(o.status) && o.paidAt);
  const thisMonth = monthKey(new Date().toISOString());
  const spentThisMonth = spent.filter((o) => monthKey(o.paidAt!) === thisMonth).reduce((sum, o) => sum + o.totalPkr, 0);

  // Last 6 calendar months, oldest first.
  const now = new Date();
  const months = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - (5 - i), 15));
    return {
      key: monthKey(d.toISOString()),
      label: d.toLocaleDateString("en-GB", { month: "short", timeZone: TZ }),
    };
  });
  const spendByMonth = months.map((m) => ({
    label: m.label,
    value: spent.filter((o) => monthKey(o.paidAt!) === m.key).reduce((sum, o) => sum + o.totalPkr, 0),
  }));

  // Ready videos first (they're waiting on the customer), then unpaid, then reviews to leave.
  const attention: { order: OrderSummary; kind: "watch" | "pay" | "review" }[] = [
    ...ready.map((order) => ({ order, kind: "watch" as const })),
    ...unpaid.map((order) => ({ order, kind: "pay" as const })),
    ...toReview.map((order) => ({ order, kind: "review" as const })),
  ].slice(0, 6);

  return {
    user,
    memberSince: (profileRes.data?.created_at as string | undefined) ?? null,
    stats: {
      onTheWay: onTheWay.length,
      ready: ready.length,
      walletBalance: wallet?.balance ?? 0,
      spentThisMonth,
      favourites: favourites.length,
      openTickets: ticketsRes.count ?? 0,
      totalOrders: placedOrders.length,
    },
    attention,
    recentOrders: placedOrders.slice(0, 5),
    recentTransactions: wallet?.transactions.slice(0, 3) ?? [],
    favourites: favourites.slice(0, 4),
    spendByMonth,
  };
}

export type DeliveredItem = OrderSummary & {
  videoUrl: string | null;
  review: { rating: number; body: string | null; reply: string | null } | null;
};

type DeliveredRow = {
  id: string;
  deliveries: { storage_path: string; is_current: boolean }[] | null;
  reviews: { rating: number; body: string | null; reply: string | null } | { rating: number; body: string | null; reply: string | null }[] | null;
};

/** Every placed order grouped for the Deliveries tab, with playable links for delivered videos. */
export async function getMyDeliveries() {
  await connection();
  await requireUserId("/account/deliveries");
  const supabase = await createClient();

  const { placedOrders } = await getMyOrdersBundle();
  const deliveredOrders = placedOrders.filter((o) => o.status === "delivered" || o.status === "completed");

  const extras = new Map<string, { path: string | null; review: DeliveredItem["review"] }>();
  if (deliveredOrders.length) {
    const { data, error } = await supabase
      .from("bookings")
      .select("id, deliveries(storage_path, is_current), reviews(rating, body, reply)")
      .in(
        "id",
        deliveredOrders.map((o) => o.id),
      );
    if (error) console.error("getMyDeliveries extras failed", error);
    for (const row of (data ?? []) as unknown as DeliveredRow[]) {
      const review = Array.isArray(row.reviews) ? (row.reviews[0] ?? null) : row.reviews;
      extras.set(row.id, { path: row.deliveries?.find((d) => d.is_current)?.storage_path ?? null, review });
    }
  }

  const paths = [...extras.values()].map((e) => e.path).filter((p): p is string => Boolean(p));
  const urls = new Map<string, string>();
  if (paths.length) {
    const { data, error } = await supabase.storage.from("deliveries").createSignedUrls(paths, 3600);
    if (error) console.error("getMyDeliveries createSignedUrls failed", error);
    for (const item of data ?? []) if (item.path && item.signedUrl) urls.set(item.path, item.signedUrl);
  }

  const withVideo = (o: OrderSummary): DeliveredItem => {
    const extra = extras.get(o.id);
    return { ...o, videoUrl: extra?.path ? (urls.get(extra.path) ?? null) : null, review: extra?.review ?? null };
  };

  return {
    ready: placedOrders.filter((o) => o.status === "delivered").map(withVideo),
    onTheWay: placedOrders.filter((o) => ON_THE_WAY_STATUSES.includes(o.status)),
    completed: placedOrders.filter((o) => o.status === "completed").map(withVideo),
    closed: placedOrders.filter((o) => CLOSED_STATUSES.includes(o.status)),
  };
}
