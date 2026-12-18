import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Sparkles, Zap } from "lucide-react";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { Container } from "@/components/shared/container";
import { buttonClass } from "@/components/ui/button";
import { type CategorySlug } from "@/data/mock";
import { getCatalogueTalents, getPublicCategories } from "@/features/catalogue/queries";
import {
  BrowseExplorer,
  type BrowseSort,
  type DeliveryBand,
  type InitialBrowseFilters,
  type PriceBand,
  type RatingBand,
} from "@/features/catalogue/components/browse-explorer";

export const metadata: Metadata = {
  title: "Browse stars | HEYLO",
  description:
    "Browse and filter verified actors, creators, singers, cricketers, comedians and hosts on HEYLO for a personalised video message.",
};

type BrowseSearchParams = Promise<Record<string, string | string[] | undefined>>;

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

const PRICE_BANDS = new Set<PriceBand>(["all", "free", "under-10k", "10k-20k", "over-20k"]);
const DELIVERY_BANDS = new Set<DeliveryBand>(["all", "24h", "48h"]);
const RATING_BANDS = new Set<RatingBand>(["all", "4.8", "4.9"]);
const SORT_KEYS = new Set<BrowseSort>(["featured", "price-asc", "price-desc", "rating", "reviews", "fastest"]);

export default function BrowsePage({ searchParams }: { searchParams: BrowseSearchParams }) {
  return (
    <Suspense fallback={<BrowseSkeleton />}>
      <BrowseContent searchParams={searchParams} />
    </Suspense>
  );
}

async function BrowseContent({ searchParams }: { searchParams: BrowseSearchParams }) {
  const [params, categoryProfiles, talents] = await Promise.all([
    searchParams,
    getPublicCategories(),
    getCatalogueTalents(),
  ]);
  const categories = categoryProfiles.map((c) => ({ slug: c.slug, name: c.name }));
  const categorySlugs = new Set<string>(categories.map((c) => c.slug));

  const rawCategory = one(params.category);
  const rawPrice = one(params.price) as PriceBand;
  const rawDelivery = one(params.delivery) as DeliveryBand;
  const rawRating = one(params.rating) as RatingBand;
  const rawSort = one(params.sort) as BrowseSort;

  const initial: InitialBrowseFilters = {
    q: one(params.q),
    category: categorySlugs.has(rawCategory) ? (rawCategory as CategorySlug) : "all",
    instant: one(params.instant) === "1" || one(params.instant) === "true",
    price: PRICE_BANDS.has(rawPrice) ? rawPrice : "all",
    delivery: DELIVERY_BANDS.has(rawDelivery) ? rawDelivery : "all",
    rating: RATING_BANDS.has(rawRating) ? rawRating : "all",
    verifiedOnly: one(params.verified) === "1" || one(params.verified) === "true",
    sort: SORT_KEYS.has(rawSort) ? rawSort : "featured",
  };

  const instantCount = talents.filter((t) => t.urgentAvailable).length;
  const activeCategoryName =
    initial.category !== "all" ? categories.find((c) => c.slug === initial.category)?.name : null;

  return (
    <>
      <section className="relative overflow-hidden border-b border-border/60 bg-surface-2/40">
        <div
          aria-hidden
          className="pointer-events-none absolute -left-24 -top-20 size-72 rounded-full bg-brand/15 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -right-16 bottom-0 size-64 rounded-full bg-accent/10 blur-3xl"
        />

        <Container className="relative py-8 sm:py-12">
          <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Browse stars" }]} />

          <div className="mt-5 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1 text-xs font-semibold text-muted">
                {initial.instant ? (
                  <>
                    <Zap className="size-3.5 text-amber-500" aria-hidden />
                    {instantCount} stars with 1hr instant delivery
                  </>
                ) : (
                  <>
                    <Sparkles className="size-3.5 text-brand" aria-hidden />
                    {talents.length} stars across {categories.length} categories
                  </>
                )}
              </div>

              <h1 className="text-3xl font-extrabold tracking-tight text-fg sm:text-5xl">
                {initial.q ? (
                  <>
                    Results for <span className="text-gradient">“{initial.q}”</span>
                  </>
                ) : activeCategoryName ? (
                  <>
                    Browse <span className="text-gradient">{activeCategoryName}</span>
                  </>
                ) : initial.instant ? (
                  <>
                    1hr Instant <span className="text-gradient">videos</span>
                  </>
                ) : (
                  <>
                    Browse <span className="text-gradient">stars</span>
                  </>
                )}
              </h1>

              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
                Filter by category, PKR price, turnaround speed and ratings to book the perfect personalised video.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Link href="/categories" className={buttonClass("outline")}>
                All categories
              </Link>
              <Link href="/account/favourites" className={buttonClass("outline")}>
                Saved stars
              </Link>
              <Link href="/join" className={buttonClass("primary")}>
                Become a star
                <ArrowRight className="size-4" aria-hidden />
              </Link>
            </div>
          </div>
        </Container>
      </section>

      <section className="py-8 sm:py-10">
        <Container>
          <BrowseExplorer talents={talents} categories={categories} initial={initial} />

          <div className="mt-10 flex flex-col items-start justify-between gap-4 rounded-2xl border border-border bg-surface p-6 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-base font-bold text-fg">Don&apos;t see who you&apos;re looking for?</h2>
              <p className="mt-1 text-sm text-muted">
                Recommend any celebrity, cricketer, singer or creator and we&apos;ll invite them to HEYLO.
              </p>
            </div>
            <Link href="/recommend" className={buttonClass("outline", "shrink-0")}>
              Recommend a star
              <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
        </Container>
      </section>

      <section className="border-t border-border/60 bg-surface-2/30 py-8 sm:py-10">
        <Container>
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="text-lg font-bold text-fg">Explore by world</h2>
            <Link href="/categories" className="text-xs font-semibold text-brand hover:underline sm:text-sm">
              See all categories →
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {categoryProfiles.map((cat) => (
              <Link
                key={cat.slug}
                href={`/c/${cat.slug}`}
                className="rounded-xl border border-border bg-surface px-3.5 py-3 transition hover:border-brand/50"
              >
                <p className="text-sm font-bold text-fg">{cat.name}</p>
                <p className="mt-0.5 line-clamp-1 text-xs text-muted">{cat.tagline}</p>
              </Link>
            ))}
          </div>
        </Container>
      </section>
    </>
  );
}

function BrowseSkeleton() {
  return (
    <Container className="py-10">
      <div className="h-10 w-56 animate-pulse rounded-md bg-surface-2" />
      <div className="mt-6 grid gap-6 lg:grid-cols-[15.5rem_minmax(0,1fr)]">
        <div className="hidden h-96 animate-pulse rounded-2xl border border-border bg-surface lg:block" />
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="aspect-[4/5] animate-pulse rounded-2xl border border-border bg-surface-2" />
          ))}
        </div>
      </div>
    </Container>
  );
}
