import "server-only";
import { connection } from "next/server";
import { requireUser, requireUserId } from "@/features/auth/queries";
import type { BookingStatus } from "@/features/studio/queries";
import { createClient } from "@/lib/supabase/server";
import { publicFileUrl } from "@/lib/supabase/storage";

export const ORDER_FILTERS = ["all", "requests", "payment", "active", "ready", "completed", "closed"] as const;
export type OrderFilter = (typeof ORDER_FILTERS)[number];

export const ORDER_SCOPES = ["placed", "creator"] as const;
export type OrderScope = (typeof ORDER_SCOPES)[number];

export type OrderSummary = {
  id: string;
  refCode: string;
  status: BookingStatus;
  isUrgent: boolean;
  serviceTitle: string;
  recipientName: string;
  fromName: string | null;
  occasionLabel: string;
  totalPkr: number;
  earningsPkr: number;
  dueAt: string | null;
  paidAt: string | null;
  deliveredAt: string | null;
  completedAt: string | null;
  closedAt: string | null;
  createdAt: string;
  hasVideo: boolean;
  hasReview: boolean;
  talentId: string;
  talentName: string;
  talentSlug: string;
  talentAvatarUrl: string | null;
  talentVerified: boolean;
  customerName: string | null;
};

export type OrderEvent = {
  id: number;
  type: string;
  fromStatus: BookingStatus | null;
  toStatus: BookingStatus | null;
  note: string | null;
  createdAt: string;
};

export type OrderReview = {
  id: string;
  rating: number;
  body: string | null;
  reply: string | null;
  repliedAt: string | null;
  createdAt: string;
};

export type OrderPaymentProof = {
  method: string | null;
  transactionId: string | null;
  status: string;
  proofUrl: string | null;
  rejectionReason: string | null;
  createdAt: string;
};

export type OrderDetail = OrderSummary & {
  instructions: string;
  isGift: boolean;
  allowPublicShare: boolean;
  subtotalPkr: number;
  customerFeePkr: number;
  safepayFeePkr: number;
  platformFeePkr: number;
  declineReason: string | null;
  videoUrl: string | null;
  hasDeliveryFile: boolean;
  paymentProof: OrderPaymentProof | null;
  review: OrderReview | null;
  events: OrderEvent[];
  tickets: { id: string; subject: string; status: string; createdAt: string }[];
  viewer: {
    isCustomer: boolean;
    isCreator: boolean;
    isAdmin: boolean;
  };
};

function toList<T>(value: T | T[] | null | undefined): T[] {
  if (!value) return [];
  return Array.isArray(value) ? value : [value];
}

type OrderListRow = {
  id: string;
  ref_code: string;
  status: BookingStatus;
  is_urgent: boolean;
  service_title: string;
  recipient_name: string;
  from_name: string | null;
  occasion: string;
  total_pkr: number;
  talent_earnings_pkr: number;
  due_at: string | null;
  paid_at: string | null;
  delivered_at: string | null;
  completed_at: string | null;
  closed_at: string | null;
  created_at: string;
  talents: {
    id: string;
    display_name: string;
    slug: string;
    avatar_path: string | null;
    is_verified: boolean;
  } | null;
  profiles: { full_name: string | null } | null;
  occasions: { label: string } | null;
  deliveries: { id: string; is_current: boolean }[];
  reviews: { id: string } | { id: string }[] | null;
};

function matchesFilter(status: BookingStatus, filter: OrderFilter): boolean {
  if (filter === "all") return true;
  if (filter === "requests") return status === "requested";
  if (filter === "payment") return status === "pending_payment" || status === "payment_under_review";
  if (filter === "active") return status === "paid" || status === "accepted" || status === "in_progress";
  if (filter === "ready") return status === "delivered";
  if (filter === "completed") return status === "completed";
  return status === "declined" || status === "expired" || status === "cancelled" || status === "refunded" || status === "disputed";
}

const ORDER_LIST_SELECT =
  "id, ref_code, status, is_urgent, service_title, recipient_name, from_name, occasion, total_pkr, talent_earnings_pkr, due_at, paid_at, delivered_at, completed_at, closed_at, created_at, talents(id, display_name, slug, avatar_path, is_verified), profiles!bookings_customer_id_fkey(full_name), occasions(label), deliveries(id, is_current), reviews(id)";

function mapOrderRows(rows: OrderListRow[]): OrderSummary[] {
  return rows.map((r) => ({
    id: r.id,
    refCode: r.ref_code,
    status: r.status,
    isUrgent: r.is_urgent,
    serviceTitle: r.service_title,
    recipientName: r.recipient_name,
    fromName: r.from_name,
    occasionLabel: r.occasions?.label ?? r.occasion,
    totalPkr: r.total_pkr,
    earningsPkr: r.talent_earnings_pkr,
    dueAt: r.due_at,
    paidAt: r.paid_at,
    deliveredAt: r.delivered_at,
    completedAt: r.completed_at,
    closedAt: r.closed_at,
    createdAt: r.created_at,
    hasVideo: toList(r.deliveries).some((d) => d.is_current),
    hasReview: toList(r.reviews).length > 0,
    talentId: r.talents?.id ?? "",
    talentName: r.talents?.display_name ?? "Creator",
    talentSlug: r.talents?.slug ?? "",
    talentAvatarUrl: publicFileUrl("avatars", r.talents?.avatar_path),
    talentVerified: Boolean(r.talents?.is_verified),
    customerName: r.profiles?.full_name ?? null,
  }));
}

export async function getMyOrdersBundle() {
  await connection();
  const userId = await requireUserId("/account/orders");
  const supabase = await createClient();

  const [placedRes, talentRes] = await Promise.all([
    supabase.from("bookings").select(ORDER_LIST_SELECT).eq("customer_id", userId).order("created_at", { ascending: false }).limit(150),
    supabase.from("talents").select("id").eq("user_id", userId).maybeSingle(),
  ]);
  const talentId = (talentRes.data?.id as string | undefined) ?? null;
  const creatorRes = talentId
    ? await supabase.from("bookings").select(ORDER_LIST_SELECT).eq("talent_id", talentId).order("created_at", { ascending: false }).limit(150)
    : { data: [], error: null };

  if (placedRes.error) {
    console.error("getMyOrdersBundle placed failed", placedRes.error);
    throw new Error(`Couldn't load orders: ${placedRes.error.message}`);
  }
  if (creatorRes.error) {
    console.error("getMyOrdersBundle creator failed", creatorRes.error);
  }

  return {
    placedOrders: mapOrderRows((placedRes.data ?? []) as unknown as OrderListRow[]),
    creatorOrders: mapOrderRows((creatorRes.data ?? []) as unknown as OrderListRow[]),
    isCreator: Boolean(talentId),
  };
}

export async function getMyOrders(filter: OrderFilter, q?: string, requestedScope?: OrderScope) {
  const { placedOrders, creatorOrders, isCreator } = await getMyOrdersBundle();
  const scope: OrderScope = requestedScope === "creator" && isCreator ? "creator" : "placed";
  const all = scope === "creator" ? creatorOrders : placedOrders;

  const needle = (q ?? "").trim().toLowerCase();
  const searched = needle
    ? all.filter((o) =>
        [o.refCode, o.talentName, o.recipientName, o.fromName, o.serviceTitle, o.occasionLabel, o.customerName]
          .filter(Boolean)
          .some((v) => String(v).toLowerCase().includes(needle)),
      )
    : all;

  const counts = Object.fromEntries(ORDER_FILTERS.map((f) => [f, 0])) as Record<OrderFilter, number>;
  for (const item of searched) {
    for (const f of ORDER_FILTERS) {
      if (matchesFilter(item.status, f)) counts[f] += 1;
    }
  }

  return {
    orders: searched.filter((o) => matchesFilter(o.status, filter)),
    counts,
    scope,
    isCreator,
  };
}

type OrderDetailReviewRow = {
  id: string;
  rating: number;
  body: string | null;
  reply: string | null;
  replied_at: string | null;
  created_at: string;
};

type OrderPaymentRow = {
  id: string;
  kind: string;
  method: string | null;
  provider_ref: string | null;
  status: string;
  raw: { proof_path?: unknown; rejection_reason?: unknown } | null;
  created_at: string;
};

type OrderDetailRow = Omit<OrderListRow, "deliveries" | "reviews" | "talents"> & {
  customer_id: string;
  instructions: string;
  is_gift: boolean;
  allow_public_share: boolean;
  subtotal_pkr: number;
  customer_fee_pkr: number;
  safepay_fee_pkr: number;
  platform_fee_pkr: number;
  decline_reason: string | null;
  talents: (NonNullable<OrderListRow["talents"]> & { user_id: string }) | null;
  deliveries: { id: string; storage_path: string; is_current: boolean }[];
  reviews: OrderDetailReviewRow | OrderDetailReviewRow[] | null;
  payments: OrderPaymentRow[];
  booking_events: {
    id: number;
    type: string;
    from_status: BookingStatus | null;
    to_status: BookingStatus | null;
    data: { note?: unknown } | null;
    created_at: string;
  }[];
};

export async function getOrderDetail(id: string): Promise<OrderDetail | null> {
  await connection();
  const user = await requireUser(`/account/orders/${id}`);
  const supabase = await createClient();

  const [bookingRes, ticketsRes] = await Promise.all([
    supabase
      .from("bookings")
      .select(
        "id, ref_code, customer_id, status, is_urgent, service_title, recipient_name, from_name, occasion, instructions, is_gift, allow_public_share, subtotal_pkr, customer_fee_pkr, safepay_fee_pkr, total_pkr, platform_fee_pkr, talent_earnings_pkr, due_at, paid_at, delivered_at, completed_at, closed_at, decline_reason, created_at, talents(id, user_id, display_name, slug, avatar_path, is_verified), profiles!bookings_customer_id_fkey(full_name), occasions(label), deliveries(id, storage_path, is_current), reviews(id, rating, body, reply, replied_at, created_at), payments(id, kind, method, provider_ref, status, raw, created_at), booking_events(id, type, from_status, to_status, data, created_at)",
      )
      .eq("id", id)
      .maybeSingle(),
    supabase
      .from("support_tickets")
      .select("id, subject, status, created_at")
      .eq("booking_id", id)
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(10),
  ]);

  if (bookingRes.error) {
    console.error("getOrderDetail failed", bookingRes.error);
    return null;
  }
  const r = bookingRes.data as unknown as OrderDetailRow | null;
  if (!r) return null;

  const isCustomer = r.customer_id === user.id;
  const isCreator = Boolean(r.talents?.user_id && r.talents.user_id === user.id);
  const isAdmin = user.role === "admin";

  const currentDelivery = toList(r.deliveries).find((d) => d.is_current);
  let videoUrl: string | null = null;
  if (currentDelivery) {
    const signed = await supabase.storage.from("deliveries").createSignedUrl(currentDelivery.storage_path, 3600);
    if (signed.error) console.error("getOrderDetail createSignedUrl failed", signed.error);
    videoUrl = signed.data?.signedUrl ?? null;
  }

  const latestCharge = [...(r.payments ?? [])]
    .filter((p) => p.kind === "charge")
    .sort((a, b) => (a.created_at > b.created_at ? -1 : 1))[0];
  let paymentProof: OrderPaymentProof | null = null;
  if (latestCharge && (isCustomer || isAdmin)) {
    const proofPath = typeof latestCharge.raw?.proof_path === "string" ? latestCharge.raw.proof_path : null;
    let proofUrl: string | null = null;
    if (proofPath) {
      const signedProof = await supabase.storage.from("payment-proofs").createSignedUrl(proofPath, 3600);
      proofUrl = signedProof.data?.signedUrl ?? null;
    }
    paymentProof = {
      method: latestCharge.method,
      transactionId: latestCharge.provider_ref,
      status: latestCharge.status,
      proofUrl,
      rejectionReason: typeof latestCharge.raw?.rejection_reason === "string" ? latestCharge.raw.rejection_reason : null,
      createdAt: latestCharge.created_at,
    };
  }

  const firstReview = toList(r.reviews)[0];
  const events: OrderEvent[] = [...(r.booking_events ?? [])]
    .sort((a, b) => (a.created_at < b.created_at ? -1 : 1))
    .map((e) => ({
      id: e.id,
      type: e.type,
      fromStatus: e.from_status,
      toStatus: e.to_status,
      note: typeof e.data?.note === "string" ? e.data.note : null,
      createdAt: e.created_at,
    }));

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
    isGift: r.is_gift,
    allowPublicShare: r.allow_public_share,
    subtotalPkr: r.subtotal_pkr,
    customerFeePkr: r.customer_fee_pkr,
    safepayFeePkr: r.safepay_fee_pkr ?? 0,
    totalPkr: r.total_pkr,
    platformFeePkr: r.platform_fee_pkr,
    earningsPkr: r.talent_earnings_pkr,
    dueAt: r.due_at,
    paidAt: r.paid_at,
    deliveredAt: r.delivered_at,
    completedAt: r.completed_at,
    closedAt: r.closed_at,
    declineReason: r.decline_reason,
    createdAt: r.created_at,
    hasVideo: Boolean(currentDelivery),
    hasDeliveryFile: Boolean(currentDelivery),
    hasReview: Boolean(firstReview),
    talentId: r.talents?.id ?? "",
    talentName: r.talents?.display_name ?? "Creator",
    talentSlug: r.talents?.slug ?? "",
    talentAvatarUrl: publicFileUrl("avatars", r.talents?.avatar_path),
    talentVerified: Boolean(r.talents?.is_verified),
    customerName: r.profiles?.full_name ?? null,
    videoUrl,
    paymentProof,
    review: firstReview
      ? {
          id: firstReview.id,
          rating: firstReview.rating,
          body: firstReview.body,
          reply: firstReview.reply,
          repliedAt: firstReview.replied_at,
          createdAt: firstReview.created_at,
        }
      : null,
    events,
    tickets: ((ticketsRes.data ?? []) as { id: string; subject: string; status: string; created_at: string }[]).map((t) => ({
      id: t.id,
      subject: t.subject,
      status: t.status,
      createdAt: t.created_at,
    })),
    viewer: { isCustomer, isCreator, isAdmin },
  };
}
