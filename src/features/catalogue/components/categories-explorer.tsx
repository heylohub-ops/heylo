"use client";

import { useMemo, useState } from "react";
import { ChevronDown, RotateCcw, SlidersHorizontal, Sparkles, X, Zap } from "lucide-react";
import { TalentCard } from "@/components/shared/talent-card";
import { focusRing } from "@/components/ui/button";
import type { CategoryProfile } from "@/data/catalogue";
import type { CategorySlug, Talent } from "@/data/mock";
import { cn } from "@/lib/utils";
import { isNewCreator } from "../rating";
import { CatalogueEmptyState } from "./catalogue-ui";
import { CategoryCard } from "./category-card";

type CategoryWithStats = {
  profile: CategoryProfile;
  stats: { stars: number; fromPrice: number; avgRating: number; instant: number };
};

type ViewMode = "categories" | "featured" | "fast";
type PriceRange = "all" | "under-10k" | "10k-20k" | "over-20k";
type DeliveryFilter = "all" | "24h" | "instant";
type SortKey = "featured" | "price-asc" | "price-desc" | "rating" | "fastest";

export function CategoriesExplorer({
  categories,
  talents,
}: {
  categories: CategoryWithStats[];
  talents: Talent[];
}) {
  const [view, setView] = useState<ViewMode>("categories");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<CategorySlug | "all">("all");
  const [priceRange, setPriceRange] = useState<PriceRange>("all");
  const [delivery, setDelivery] = useState<DeliveryFilter>("all");
  const [sort, setSort] = useState<SortKey>("featured");

  const hasCustomFilters =
    categoryFilter !== "all" || priceRange !== "all" || delivery !== "all" || sort !== "featured";

  const showTalentGrid = view !== "categories" || filtersOpen || hasCustomFilters;

  const filteredTalents = useMemo(() => {
    let list = talents.filter((talent) => {
      if (view === "featured" && (isNewCreator(talent) || !(talent.verified && talent.rating >= 4.8))) return false;
      if (view === "fast" && !(talent.deliveryHours <= 24 || talent.urgentAvailable)) return false;
      if (categoryFilter !== "all" && talent.category !== categoryFilter) return false;
      if (priceRange === "under-10k" && (talent.hasServices === false || talent.price >= 10000)) return false;
      if (priceRange === "10k-20k" && (talent.price < 10000 || talent.price > 20000)) return false;
      if (priceRange === "over-20k" && talent.price <= 20000) return false;
      if (delivery === "24h" && !(talent.deliveryHours <= 24 || talent.urgentAvailable)) return false;
      if (delivery === "instant" && !talent.urgentAvailable) return false;
      return true;
    });

    list = [...list];
    if (sort === "featured") {
      list.sort((a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount);
    } else if (sort === "price-asc") {
      list.sort((a, b) => (a.hasServices === false ? Number.MAX_SAFE_INTEGER : a.price) - (b.hasServices === false ? Number.MAX_SAFE_INTEGER : b.price));
    } else if (sort === "price-desc") {
      list.sort((a, b) => b.price - a.price);
    } else if (sort === "rating") {
      list.sort((a, b) => Number(isNewCreator(a)) - Number(isNewCreator(b)) || b.rating - a.rating || b.reviewCount - a.reviewCount);
    } else if (sort === "fastest") {
      list.sort(
        (a, b) =>
          Number(b.urgentAvailable) - Number(a.urgentAvailable) || a.deliveryHours - b.deliveryHours,
      );
    }

    return list;
  }, [talents, view, categoryFilter, priceRange, delivery, sort]);

  function toggleView(target: "featured" | "fast") {
    setView((current) => (current === target ? "categories" : target));
  }

  function resetAll() {
    setView("categories");
    setFiltersOpen(false);
    setCategoryFilter("all");
    setPriceRange("all");
    setDelivery("all");
    setSort("featured");
  }

  function clearFiltersOnly() {
    setCategoryFilter("all");
    setPriceRange("all");
    setDelivery("all");
    setSort("featured");
  }

  const pillBase =
    "inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold transition";
  const pillIdle = "border-border bg-surface text-fg hover:border-brand/50 hover:text-brand";
  const pillActive = "border-brand bg-brand text-white dark:text-slate-950";

  return (
    <>
      <div className="mb-5 flex flex-col gap-4 sm:mb-6 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h2 id="all-categories" className="text-3xl font-bold tracking-tight text-fg sm:text-4xl">
            Every kind of star
          </h2>
          <p className="mt-2 text-sm text-muted sm:text-base">
            Start broad, then narrow it down. Save a few favourites as you go.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2" role="toolbar" aria-label="Browse stars">
          <button
            type="button"
            onClick={() => toggleView("featured")}
            aria-pressed={view === "featured"}
            className={cn(pillBase, view === "featured" ? pillActive : pillIdle, focusRing)}
          >
            <Sparkles className="size-3.5" aria-hidden />
            Featured
          </button>

          <button
            type="button"
            onClick={() => toggleView("fast")}
            aria-pressed={view === "fast"}
            className={cn(pillBase, view === "fast" ? pillActive : pillIdle, focusRing)}
          >
            <Zap className="size-3.5" aria-hidden />
            24h delivery
          </button>

          <button
            type="button"
            onClick={() => setFiltersOpen((open) => !open)}
            aria-expanded={filtersOpen}
            className={cn(
              pillBase,
              filtersOpen || hasCustomFilters ? pillActive : pillIdle,
              focusRing,
            )}
          >
            <SlidersHorizontal className="size-3.5" aria-hidden />
            Filters
            {hasCustomFilters && (
              <span className="ml-0.5 grid size-4 place-items-center rounded-full bg-white/25 text-[10px] font-bold">
                {[categoryFilter !== "all", priceRange !== "all", delivery !== "all", sort !== "featured"].filter(Boolean).length}
              </span>
            )}
          </button>
        </div>
      </div>

      {filtersOpen && (
        <div className="mb-6 rounded-2xl border border-border bg-surface p-4 sm:p-5">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <label className="grid gap-1.5 text-xs font-semibold text-muted">
              Category
              <div className="relative">
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value as CategorySlug | "all")}
                  className={cn(
                    "h-9 w-full cursor-pointer appearance-none rounded-lg border border-border bg-bg pl-3 pr-8 text-xs font-semibold text-fg outline-none transition hover:border-brand/50 focus:border-brand",
                    focusRing,
                  )}
                >
                  <option value="all">All categories</option>
                  {categories.map(({ profile }) => (
                    <option key={profile.slug} value={profile.slug}>
                      {profile.name}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted" aria-hidden />
              </div>
            </label>

            <label className="grid gap-1.5 text-xs font-semibold text-muted">
              Price
              <div className="relative">
                <select
                  value={priceRange}
                  onChange={(e) => setPriceRange(e.target.value as PriceRange)}
                  className={cn(
                    "h-9 w-full cursor-pointer appearance-none rounded-lg border border-border bg-bg pl-3 pr-8 text-xs font-semibold text-fg outline-none transition hover:border-brand/50 focus:border-brand",
                    focusRing,
                  )}
                >
                  <option value="all">Any price</option>
                  <option value="under-10k">Under PKR 10,000</option>
                  <option value="10k-20k">PKR 10,000 to 20,000</option>
                  <option value="over-20k">PKR 20,000+</option>
                </select>
                <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted" aria-hidden />
              </div>
            </label>

            <label className="grid gap-1.5 text-xs font-semibold text-muted">
              Delivery speed
              <div className="relative">
                <select
                  value={delivery}
                  onChange={(e) => setDelivery(e.target.value as DeliveryFilter)}
                  className={cn(
                    "h-9 w-full cursor-pointer appearance-none rounded-lg border border-border bg-bg pl-3 pr-8 text-xs font-semibold text-fg outline-none transition hover:border-brand/50 focus:border-brand",
                    focusRing,
                  )}
                >
                  <option value="all">Any speed</option>
                  <option value="24h">24h delivery</option>
                  <option value="instant">1hr instant</option>
                </select>
                <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted" aria-hidden />
              </div>
            </label>

            <label className="grid gap-1.5 text-xs font-semibold text-muted">
              Sort by
              <div className="relative">
                <select
                  value={sort}
                  onChange={(e) => setSort(e.target.value as SortKey)}
                  className={cn(
                    "h-9 w-full cursor-pointer appearance-none rounded-lg border border-border bg-bg pl-3 pr-8 text-xs font-semibold text-fg outline-none transition hover:border-brand/50 focus:border-brand",
                    focusRing,
                  )}
                >
                  <option value="featured">Featured</option>
                  <option value="price-asc">Price: low to high</option>
                  <option value="price-desc">Price: high to low</option>
                  <option value="rating">Top rated</option>
                  <option value="fastest">Fastest delivery</option>
                </select>
                <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted" aria-hidden />
              </div>
            </label>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3">
            <p className="text-xs text-muted">
              Showing <span className="font-semibold text-fg">{filteredTalents.length}</span> of {talents.length} stars
            </p>
            <div className="flex items-center gap-3">
              {hasCustomFilters && (
                <button
                  type="button"
                  onClick={clearFiltersOnly}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-muted transition hover:text-brand",
                    focusRing,
                  )}
                >
                  <RotateCcw className="size-3.5" aria-hidden />
                  Clear filters
                </button>
              )}
              <button
                type="button"
                onClick={resetAll}
                className={cn(
                  "inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-brand transition hover:underline",
                  focusRing,
                )}
              >
                <X className="size-3.5" aria-hidden />
                Show categories
              </button>
            </div>
          </div>
        </div>
      )}

      {!showTalentGrid ? (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map(({ profile, stats }, index) => (
            <li key={profile.slug} className={profile.featured ? "sm:col-span-2" : undefined}>
              <CategoryCard category={profile} stats={stats} featured={profile.featured} priority={index < 2} />
            </li>
          ))}
        </ul>
      ) : (
        <>
          {!filtersOpen && (
            <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm text-muted">
                <span className="font-semibold text-fg">{filteredTalents.length}</span>{" "}
                {view === "featured" ? "featured stars" : "stars with 24h or 1hr delivery"}
              </p>
              <button
                type="button"
                onClick={resetAll}
                className={cn(
                  "inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold text-brand transition hover:underline",
                  focusRing,
                )}
              >
                Back to all categories
              </button>
            </div>
          )}

          {filteredTalents.length === 0 ? (
            <CatalogueEmptyState
              icon={SlidersHorizontal}
              title="No stars match those filters"
              body="Try widening your price range, category or delivery speed."
            >
              <button
                type="button"
                onClick={resetAll}
                className="inline-flex h-10 items-center gap-1.5 rounded-md border border-border bg-surface px-4 text-sm font-semibold text-fg transition hover:border-brand hover:text-brand"
              >
                <RotateCcw className="size-4" aria-hidden />
                Reset view
              </button>
            </CatalogueEmptyState>
          ) : (
            <ul className="grid grid-cols-2 gap-x-3 gap-y-6 sm:gap-x-5 sm:gap-y-8 lg:grid-cols-4">
              {filteredTalents.map((talent) => (
                <li key={talent.id}>
                  <TalentCard talent={talent} />
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </>
  );
}
