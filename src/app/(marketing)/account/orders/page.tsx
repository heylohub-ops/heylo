import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BadgeCheck, Heart, Package, Plus, Star } from "lucide-react";
import { PageBanner, Panel } from "@/components/shared/dashboard-ui";
import { buttonClass } from "@/components/ui/button";
import type { Talent } from "@/data/mock";
import { getPublicTalents } from "@/features/catalogue/queries";
import { getMyFavoriteTalents } from "@/features/favorites/queries";
import { OrdersExplorer } from "@/features/orders/components/orders-explorer";
import { ORDER_FILTERS, ORDER_SCOPES, getMyOrdersBundle } from "@/features/orders/queries";
import { formatPKR } from "@/lib/utils";

export const metadata: Metadata = {
  title: "My orders | HEYLO",
  description: "Book a new video, track your requests and rebook your favourite creators.",
  robots: { index: false, follow: false },
};

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export default async function OrdersPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const filter = ORDER_FILTERS.find((f) => f === one(params.status)) ?? "all";
  const scope = ORDER_SCOPES.find((s) => s === one(params.scope)) ?? "placed";
  const q = one(params.q);

  const [{ placedOrders, creatorOrders, isCreator }, favourites] = await Promise.all([getMyOrdersBundle(), getMyFavoriteTalents()]);
  const fromFavourites = favourites.length > 0;
  const suggestions: Talent[] = (fromFavourites ? favourites : await getPublicTalents()).slice(0, 4);
  const inProgress = placedOrders.filter((o) =>
    ["requested", "pending_payment", "payment_under_review", "paid", "accepted", "in_progress"].includes(o.status),
  ).length;

  return (
    <>
      <PageBanner
        title="Requests & Orders"
        subtitle="Send a request to a creator, upload payment proof after approval, and watch your deliveries."
        icon={Package}
        tone="amber"
        facts={[
          { label: "In progress", value: inProgress },
          { label: "All requests", value: placedOrders.length },
        ]}
      />

      <Panel
        title="Place a new order"
        className="mb-6"
        action={
          <Link href="/browse" className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline">
            Browse all creators <ArrowRight className="size-3.5" aria-hidden />
          </Link>
        }
      >
        <p className="-mt-2 mb-4 flex items-center gap-1.5 text-xs text-muted">
          {fromFavourites ? (
            <>
              <Heart className="size-3.5 fill-rose-500 text-rose-500" aria-hidden /> From your favourites
            </>
          ) : (
            "Popular on HEYLO right now"
          )}
        </p>
        {suggestions.length === 0 ? (
          <Link href="/browse" className={buttonClass("primary", "gap-2")}>
            <Plus className="size-4" aria-hidden /> Find a creator
          </Link>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {suggestions.map((talent) => (
              <li key={talent.id}>
                <SuggestionCard talent={talent} />
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <OrdersExplorer
        placedOrders={placedOrders}
        creatorOrders={creatorOrders}
        isCreator={isCreator}
        initialFilter={filter}
        initialQ={q}
        initialScope={scope}
      />
    </>
  );
}

function SuggestionCard({ talent }: { talent: Talent }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-border bg-surface-2/40 p-3">
      <span className="relative size-11 shrink-0 overflow-hidden rounded-full border border-border bg-surface-2">
        <Image src={talent.avatarUrl} alt="" fill sizes="44px" className="object-cover" />
      </span>
      <div className="min-w-0 flex-1">
        <Link href={`/t/${talent.slug}`} className="flex items-center gap-1 truncate text-sm font-semibold text-fg hover:text-brand">
          <span className="truncate">{talent.name}</span>
          {talent.verified && <BadgeCheck className="size-3.5 shrink-0 text-brand" aria-label="Verified" />}
        </Link>
        <p className="flex items-center gap-1.5 text-xs text-muted">
          <span className="tabular-nums">{formatPKR(talent.price)}</span>
          {talent.reviewCount > 0 && (
            <>
              <span aria-hidden>·</span>
              <Star className="size-3 fill-gold text-gold" aria-hidden />
              {talent.rating.toFixed(1)}
            </>
          )}
        </p>
      </div>
      <Link href={`/book/${talent.slug}`} className={buttonClass("primary", "h-8 shrink-0 px-3 text-xs")} aria-label={`Book ${talent.name}`}>
        Book
      </Link>
    </div>
  );
}
