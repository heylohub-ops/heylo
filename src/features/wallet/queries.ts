import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { connection } from "next/server";
import { getAuthUserId } from "@/features/auth/queries";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createPublicClient } from "@/lib/supabase/public";
import { createClient } from "@/lib/supabase/server";

export type WalletFees = {
  serviceFeePct: number;
  topupFeePct: number;
  topupFeeFixedPkr: number;
  minTopupPkr: number;
  maxTopupPkr: number;
  testPayments: boolean;
};

export const DEFAULT_WALLET_FEES: WalletFees = {
  serviceFeePct: 0,
  topupFeePct: 2.9,
  topupFeeFixedPkr: 30,
  minTopupPkr: 500,
  maxTopupPkr: 100000,
  testPayments: false,
};

/** Public fee settings, shown in checkout and on the wallet page. The RPCs recompute them. */
export async function getWalletFees(): Promise<WalletFees> {
  "use cache";
  cacheLife("hours");
  cacheTag("platform-settings");

  if (!isSupabaseConfigured) return DEFAULT_WALLET_FEES;
  const { data } = await createPublicClient()
    .from("platform_settings")
    .select("service_fee_pct, topup_fee_pct, topup_fee_fixed_pkr, min_topup_pkr, max_topup_pkr, test_payments_enabled")
    .maybeSingle();
  if (!data) return DEFAULT_WALLET_FEES;
  return {
    serviceFeePct: Number(data.service_fee_pct ?? 0),
    topupFeePct: Number(data.topup_fee_pct ?? DEFAULT_WALLET_FEES.topupFeePct),
    topupFeeFixedPkr: Number(data.topup_fee_fixed_pkr ?? DEFAULT_WALLET_FEES.topupFeeFixedPkr),
    minTopupPkr: Number(data.min_topup_pkr ?? DEFAULT_WALLET_FEES.minTopupPkr),
    maxTopupPkr: Number(data.max_topup_pkr ?? DEFAULT_WALLET_FEES.maxTopupPkr),
    testPayments: Boolean(data.test_payments_enabled),
  };
}

/** Signed-in user's wallet balance, or null when signed out. Call inside <Suspense>. */
export async function getMyWalletBalance(): Promise<number | null> {
  await connection();
  const userId = await getAuthUserId();
  if (!userId) return null;
  const supabase = await createClient();
  const { data } = await supabase.from("wallets").select("balance_pkr").eq("customer_id", userId).maybeSingle();
  return Number(data?.balance_pkr ?? 0);
}

export type WalletTransaction = {
  id: number;
  type: "topup" | "order_charge" | "order_refund" | "adjustment";
  amountPkr: number;
  balanceAfter: number;
  note: string | null;
  bookingId: string | null;
  bookingRef: string | null;
  createdAt: string;
};

export type WalletTopup = {
  id: string;
  creditPkr: number;
  feePkr: number;
  chargedPkr: number;
  provider: string;
  status: "initiated" | "succeeded" | "failed" | "expired";
  createdAt: string;
};

export async function getMyWallet(): Promise<{
  balance: number;
  transactions: WalletTransaction[];
  pendingTopups: WalletTopup[];
} | null> {
  await connection();
  const userId = await getAuthUserId();
  if (!userId) return null;
  const supabase = await createClient();

  const [wallet, txns, topups] = await Promise.all([
    supabase.from("wallets").select("balance_pkr").eq("customer_id", userId).maybeSingle(),
    supabase
      .from("wallet_transactions")
      .select("id, type, amount_pkr, balance_after, note, booking_id, created_at, bookings(ref_code)")
      .eq("customer_id", userId)
      .order("created_at", { ascending: false })
      .limit(100),
    supabase
      .from("wallet_topups")
      .select("id, credit_pkr, fee_pkr, charged_pkr, provider, status, created_at")
      .eq("customer_id", userId)
      .eq("status", "initiated")
      .order("created_at", { ascending: false })
      .limit(5),
  ]);

  if (txns.error) console.error("getMyWallet transactions failed", txns.error);

  return {
    balance: Number(wallet.data?.balance_pkr ?? 0),
    transactions: (txns.data ?? []).map((row) => {
      const booking = (Array.isArray(row.bookings) ? row.bookings[0] : row.bookings) as { ref_code?: string } | null;
      return {
        id: row.id as number,
        type: row.type as WalletTransaction["type"],
        amountPkr: Number(row.amount_pkr),
        balanceAfter: Number(row.balance_after),
        note: (row.note as string | null) ?? null,
        bookingId: (row.booking_id as string | null) ?? null,
        bookingRef: booking?.ref_code ?? null,
        createdAt: row.created_at as string,
      };
    }),
    pendingTopups: (topups.data ?? []).map((row) => ({
      id: row.id as string,
      creditPkr: Number(row.credit_pkr),
      feePkr: Number(row.fee_pkr),
      chargedPkr: Number(row.charged_pkr),
      provider: row.provider as string,
      status: row.status as WalletTopup["status"],
      createdAt: row.created_at as string,
    })),
  };
}
