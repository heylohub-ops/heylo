import { Suspense } from "react";
import type { Metadata } from "next";
import { Container } from "@/components/shared/container";
import { OrdersExplorer } from "@/features/orders/components/orders-explorer";
import {
  ORDER_FILTERS,
  ORDER_SCOPES,
  getMyOrdersBundle,
} from "@/features/orders/queries";

export const metadata: Metadata = {
  title: "My orders | HEYLO",
  description: "Track your video requests, watch delivered videos, share with friends and leave reviews.",
  robots: { index: false, follow: false },
};

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

type OrdersSearchParams = Promise<Record<string, string | string[] | undefined>>;

export default function OrdersPage({ searchParams }: { searchParams: OrdersSearchParams }) {
  return (
    <Suspense fallback={<OrdersSkeleton />}>
      <OrdersContent searchParams={searchParams} />
    </Suspense>
  );
}

async function OrdersContent({ searchParams }: { searchParams: OrdersSearchParams }) {
  const params = await searchParams;
  const rawFilter = one(params.status);
  const filter = ORDER_FILTERS.find((f) => f === rawFilter) ?? "all";
  const rawScope = one(params.scope);
  const requestedScope = ORDER_SCOPES.find((s) => s === rawScope) ?? "placed";
  const q = one(params.q);

  const { placedOrders, creatorOrders, isCreator } = await getMyOrdersBundle();

  return (
    <OrdersExplorer
      placedOrders={placedOrders}
      creatorOrders={creatorOrders}
      isCreator={isCreator}
      initialFilter={filter}
      initialQ={q}
      initialScope={requestedScope}
    />
  );
}

function OrdersSkeleton() {
  return (
    <Container className="py-10">
      <div className="h-9 w-48 animate-pulse rounded-md bg-surface-2" />
      <div className="mt-6 space-y-4">
        <div className="h-28 animate-pulse rounded-2xl border border-border bg-surface" />
        <div className="h-28 animate-pulse rounded-2xl border border-border bg-surface" />
      </div>
    </Container>
  );
}
