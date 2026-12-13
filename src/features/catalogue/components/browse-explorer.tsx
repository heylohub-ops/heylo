"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  BadgeCheck,
  ChevronDown,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Star,
  X,
  Zap,
} from "lucide-react";
import { TalentCard } from "@/components/shared/talent-card";
import { buttonClass, focusRing } from "@/components/ui/button";
import type { Category, CategorySlug, Talent } from "@/data/mock";
import { cn } from "@/lib/utils";
import { isNewCreator } from "../rating";
import { CatalogueEmptyState } from "./catalogue-ui";

export type PriceBand = "all" | "free" | "under-10k" | "10k-20k" | "over-20k";
export type DeliveryBand = "all" | "24h" | "48h";
export type RatingBand = "all" | "4.8" | "4.9";
export type BrowseSort = "featured" | "price-asc" | "price-desc" | "rating" | "reviews" | "fastest";

export type InitialBrowseFilters = {
  q: string;
  category: CategorySlug | "all";
  instant: boolean;
  price: PriceBand;
  delivery: DeliveryBand;
  rating: RatingBand;
  verifiedOnly: boolean;
  sort: BrowseSort;
};

const PRICE_OPTIONS: { value: PriceBand; label: string }[] = [
  { value: "all", label: "Any price" },
  { value: "free", label: "Free (PKR 0)" },
  { value: "under-10k", label: "Under PKR 10,000" },
  { value: "10k-20k", label: "PKR 10,000 – 20,000" },
  { value: "over-20k", label: "PKR 20,000+" },
];

const DELIVERY_OPTIONS: { value: DeliveryBand; label: string }[] = [
  { value: "all", label: "Any turnaround" },
  { value: "24h", label: "Within 24 hours" },
  { value: "48h", label: "Within 48 hours" },
];

const RATING_OPTIONS: { value: RatingBand; label: string }[] = [
  { value: "all", label: "Any rating" },
  { value: "4.8", label: "4.8★ & up" },
  { value: "4.9", label: "4.9★ & up" },
];

const SORT_OPTIONS: { value: BrowseSort; label: string }[] = [
  { value: "featured", label: "Featured" },
  { value: "reviews", label: "Most popular" },
  { value: "rating", label: "Top rated" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
  { value: "fastest", label: "Fastest delivery" },
];

function buildBrowseUrl(state: InitialBrowseFilters): string {
  const sp = new URLSearchParams();
  if (state.q.trim()) sp.set("q", state.q.trim());
  if (state.category !== "all") sp.set("category", state.category);
  if (state.instant) sp.set("instant", "1");
  if (state.price !== "all") sp.set("price", state.price);
  if (state.delivery !== "all") sp.set("delivery", state.delivery);
  if (state.rating !== "all") sp.set("rating", state.rating);
  if (state.verifiedOnly) sp.set("verified", "1");
  if (state.sort !== "featured") sp.set("sort", state.sort);
  const qs = sp.toString();
  return qs ? `/browse?${qs}` : "/browse";
}

export function BrowseExplorer({
  talents,
  categories,
  initial,
}: {
  talents: Talent[];
  categories: Category[];
  initial: InitialBrowseFilters;
}) {
  const [filters, setFilters] = useState<InitialBrowseFilters>(initial);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  useEffect(() => {
    const onExternalQuery = (e: Event) => {
      const q = (e as CustomEvent<string>).detail ?? "";
      setFilters((prev) => ({ ...prev, q }));
    };
    window.addEventListener("heylo:browse-query", onExternalQuery);
    return () => window.removeEventListener("heylo:browse-query", onExternalQuery);
  }, []);

  function update(patch: Partial<InitialBrowseFilters>) {
    setFilters((prev) => {
      const next = { ...prev, ...patch };
      window.history.replaceState(null, "", buildBrowseUrl(next));
      return next;
    });
  }

  function resetAll() {
    const clean: InitialBrowseFilters = {
      q: "",
      category: "all",
      instant: false,
      price: "all",
      delivery: "all",
      rating: "all",
      verifiedOnly: false,
      sort: "featured",
    };
    setFilters(clean);
    window.history.replaceState(null, "", "/browse");
  }

  const categoryCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const t of talents) {
      map.set(t.category, (map.get(t.category) ?? 0) + 1);
    }
    return map;
  }, [talents]);

  const visible = useMemo(() => {
    const needle = filters.q.trim().toLowerCase();
    const list = talents.filter((t) => {
      if (filters.category !== "all" && t.category !== filters.category) return false;
      if (filters.instant && !t.urgentAvailable) return false;
      if (filters.verifiedOnly && !t.verified) return false;
      if (filters.price === "free" && (t.hasServices === false || t.price > 0)) return false;
      if (filters.price === "under-10k" && (t.hasServices === false || t.price >= 10000)) return false;
      if (filters.price === "10k-20k" && (t.price < 10000 || t.price > 20000)) return false;
      if (filters.price === "over-20k" && t.price <= 20000) return false;
      if (filters.delivery === "24h" && t.deliveryHours > 24) return false;
      if (filters.delivery === "48h" && t.deliveryHours > 48) return false;
      if (filters.rating === "4.8" && (isNewCreator(t) || t.rating < 4.8)) return false;
      if (filters.rating === "4.9" && (isNewCreator(t) || t.rating < 4.9)) return false;
      if (needle) {
        const match =
          t.name.toLowerCase().includes(needle) ||
          t.categoryLabel.toLowerCase().includes(needle) ||
          t.slug.toLowerCase().includes(needle);
        if (!match) return false;
      }
      return true;
    });

    const sorted = [...list];
    if (filters.sort === "price-asc") {
      sorted.sort((a, b) => (a.hasServices === false ? Number.MAX_SAFE_INTEGER : a.price) - (b.hasServices === false ? Number.MAX_SAFE_INTEGER : b.price));
    }
    if (filters.sort === "price-desc") sorted.sort((a, b) => b.price - a.price);
    if (filters.sort === "rating") {
      sorted.sort((a, b) => Number(isNewCreator(a)) - Number(isNewCreator(b)) || b.rating - a.rating || b.reviewCount - a.reviewCount);
    }
    if (filters.sort === "reviews") sorted.sort((a, b) => b.reviewCount - a.reviewCount || b.rating - a.rating);
    if (filters.sort === "fastest") sorted.sort((a, b) => a.deliveryHours - b.deliveryHours || Number(b.urgentAvailable) - Number(a.urgentAvailable));
    return sorted;
  }, [talents, filters]);

  const activeChips: { key: string; label: string; clear: () => void }[] = [];
  if (filters.q.trim()) activeChips.push({ key: "q", label: `“${filters.q.trim()}”`, clear: () => update({ q: "" }) });
  if (filters.category !== "all") {
    const label = categories.find((c) => c.slug === filters.category)?.name ?? filters.category;
    activeChips.push({ key: "cat", label, clear: () => update({ category: "all" }) });
  }
  if (filters.instant) activeChips.push({ key: "instant", label: "1hr delivery", clear: () => update({ instant: false }) });
  if (filters.price !== "all") {
    const label = PRICE_OPTIONS.find((o) => o.value === filters.price)?.label ?? filters.price;
    activeChips.push({ key: "price", label, clear: () => update({ price: "all" }) });
  }
  if (filters.delivery !== "all") {
    const label = DELIVERY_OPTIONS.find((o) => o.value === filters.delivery)?.label ?? filters.delivery;
    activeChips.push({ key: "delivery", label, clear: () => update({ delivery: "all" }) });
  }
  if (filters.rating !== "all") {
    activeChips.push({ key: "rating", label: `${filters.rating}★+`, clear: () => update({ rating: "all" }) });
  }
  if (filters.verifiedOnly) {
    activeChips.push({ key: "verified", label: "Verified", clear: () => update({ verifiedOnly: false }) });
  }

  const hasAnyFilter = activeChips.length > 0 || filters.sort !== "featured";
  const showSpotlightRanks = filters.sort === "featured" && activeChips.length === 0;

  return (
    <div className="grid gap-6">
      {/* Search + horizontal Cameo category pills */}
      <div className="grid gap-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-brand" aria-hidden />
            <label htmlFor="browse-search-input" className="sr-only">
              Search stars by name or category
            </label>
            <input
              id="browse-search-input"
              type="search"
              value={filters.q}
              onChange={(e) => update({ q: e.target.value })}
              placeholder="Search actors, creators, singers, cricketers..."
              autoComplete="off"
              className={cn(
                "h-11 w-full rounded-xl border border-border bg-surface pl-10 pr-10 text-sm text-fg shadow-sm outline-none transition placeholder:text-muted focus:border-brand focus:ring-2 focus:ring-brand/20",
                focusRing,
              )}
            />
            {filters.q && (
              <button
                type="button"
                onClick={() => update({ q: "" })}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-full text-muted hover:bg-surface-2 hover:text-fg"
              >
                <X className="size-4" aria-hidden />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => update({ instant: !filters.instant })}
              aria-pressed={filters.instant}
              className={cn(
                "inline-flex h-11 shrink-0 items-center gap-1.5 rounded-xl border px-4 text-xs font-semibold transition sm:text-sm",
                filters.instant
                  ? "border-brand bg-brand text-white dark:text-slate-950"
                  : "border-border bg-surface text-fg hover:border-brand/50",
                focusRing,
              )}
            >
              <Zap className="size-4" aria-hidden />
              1hr Delivery
            </button>

            <button
              type="button"
              onClick={() => setMobileFiltersOpen((v) => !v)}
              aria-expanded={mobileFiltersOpen}
              className={cn(
                "inline-flex h-11 shrink-0 items-center gap-1.5 rounded-xl border border-border bg-surface px-4 text-xs font-semibold text-fg transition hover:border-brand/50 lg:hidden",
                focusRing,
              )}
            >
              <SlidersHorizontal className="size-4" aria-hidden />
              Filters
              {activeChips.length > 0 && (
                <span className="ml-0.5 grid size-5 place-items-center rounded-full bg-brand text-[10px] font-bold text-white dark:text-slate-950">
                  {activeChips.length}
                </span>
              )}
            </button>
          </div>
        </div>

        <nav aria-label="Filter by category" className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
          <button
            type="button"
            onClick={() => update({ category: "all" })}
            aria-pressed={filters.category === "all"}
            className={cn(
              "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition sm:text-sm",
              filters.category === "all"
                ? "border-brand bg-brand text-white dark:text-slate-950"
                : "border-border bg-surface text-muted hover:border-brand/40 hover:text-fg",
              focusRing,
            )}
          >
            All stars
            <span className="tabular-nums opacity-75">{talents.length}</span>
          </button>

          {categories.map((cat) => {
            const active = filters.category === cat.slug;
            return (
              <button
                key={cat.slug}
                type="button"
                onClick={() => update({ category: cat.slug })}
                aria-pressed={active}
                className={cn(
                  "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition sm:text-sm",
                  active
                    ? "border-brand bg-brand text-white dark:text-slate-950"
                    : "border-border bg-surface text-muted hover:border-brand/40 hover:text-fg",
                  focusRing,
                )}
              >
                {cat.name}
                <span className="tabular-nums opacity-75">{categoryCounts.get(cat.slug) ?? 0}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Main 2-column Cameo layout: sticky filter rail + portrait results grid */}
      <div className="grid gap-8 lg:grid-cols-[15.5rem_minmax(0,1fr)] lg:items-start">
        <aside
          aria-label="Browse filters"
          className={cn(
            "rounded-2xl border border-border bg-surface p-5 lg:sticky lg:top-20 lg:block",
            mobileFiltersOpen ? "block" : "hidden",
          )}
        >
          <div className="flex items-center justify-between border-b border-border pb-3">
            <h2 className="flex items-center gap-2 text-sm font-bold text-fg">
              <SlidersHorizontal className="size-4 text-brand" aria-hidden />
              Filters
            </h2>
            {hasAnyFilter && (
              <button
                type="button"
                onClick={resetAll}
                className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
              >
                <RotateCcw className="size-3" aria-hidden />
                Reset
              </button>
            )}
          </div>

          <div className="mt-4 grid gap-5">
            <FilterGroup title="Price (PKR)">
              {PRICE_OPTIONS.map((opt) => (
                <RadioPill
                  key={opt.value}
                  name="price"
                  checked={filters.price === opt.value}
                  label={opt.label}
                  onChange={() => update({ price: opt.value })}
                />
              ))}
            </FilterGroup>

            <FilterGroup title="Delivery speed">
              <label className="flex cursor-pointer items-center gap-2.5 rounded-lg px-1 py-1 text-sm text-fg">
                <input
                  type="checkbox"
                  checked={filters.instant}
                  onChange={(e) => update({ instant: e.target.checked })}
                  className="size-4 accent-[var(--brand)]"
                />
                <span className="inline-flex items-center gap-1 font-medium">
                  <Zap className="size-3.5 text-amber-500" aria-hidden />
                  1hr Instant delivery
                </span>
              </label>
              {DELIVERY_OPTIONS.map((opt) => (
                <RadioPill
                  key={opt.value}
                  name="delivery"
                  checked={filters.delivery === opt.value}
                  label={opt.label}
                  onChange={() => update({ delivery: opt.value })}
                />
              ))}
            </FilterGroup>

            <FilterGroup title="Minimum rating">
              {RATING_OPTIONS.map((opt) => (
                <RadioPill
                  key={opt.value}
                  name="rating"
                  checked={filters.rating === opt.value}
                  label={opt.label}
                  icon={opt.value !== "all" ? <Star className="size-3.5 fill-gold text-gold" aria-hidden /> : undefined}
                  onChange={() => update({ rating: opt.value })}
                />
              ))}
            </FilterGroup>

            <FilterGroup title="Trust">
              <label className="flex cursor-pointer items-center gap-2.5 rounded-lg px-1 py-1 text-sm text-fg">
                <input
                  type="checkbox"
                  checked={filters.verifiedOnly}
                  onChange={(e) => update({ verifiedOnly: e.target.checked })}
                  className="size-4 accent-[var(--brand)]"
                />
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <BadgeCheck className="size-4 text-brand" aria-hidden />
                  Verified stars only
                </span>
              </label>
            </FilterGroup>
          </div>
        </aside>

        <div className="min-w-0">
          {/* Toolbar: result count + active chips + Sort dropdown */}
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-surface px-4 py-3">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-medium text-fg">
                Showing <span className="font-bold tabular-nums">{visible.length}</span>{" "}
                {visible.length === 1 ? "star" : "stars"}
              </p>

              {activeChips.map((chip) => (
                <button
                  key={chip.key}
                  type="button"
                  onClick={chip.clear}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full border border-brand/30 bg-brand-soft px-2.5 py-0.5 text-xs font-semibold text-fg transition hover:border-brand",
                    focusRing,
                  )}
                >
                  {chip.label}
                  <X className="size-3 text-muted" aria-hidden />
                </button>
              ))}
            </div>

            <div className="relative">
              <label htmlFor="browse-sort" className="sr-only">
                Sort stars
              </label>
              <select
                id="browse-sort"
                value={filters.sort}
                onChange={(e) => update({ sort: e.target.value as BrowseSort })}
                className={cn(
                  "h-9 appearance-none rounded-lg border border-border bg-bg pl-3 pr-8 text-xs font-semibold text-fg outline-none transition hover:border-brand/50 sm:text-sm",
                  focusRing,
                )}
              >
                {SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    Sort: {opt.label}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-2.5 top-1/2 size-4 -translate-y-1/2 text-muted"
                aria-hidden
              />
            </div>
          </div>

          {visible.length === 0 ? (
            <CatalogueEmptyState
              icon={Search}
              title="No stars match your search"
              body="Try loosening your price or delivery filters, or explore every category."
            >
              <div className="flex flex-wrap justify-center gap-2">
                <button type="button" onClick={resetAll} className={buttonClass("primary")}>
                  Reset filters
                </button>
                <Link
                  href={filters.q.trim() ? `/recommend?name=${encodeURIComponent(filters.q.trim())}` : "/recommend"}
                  className={buttonClass("outline")}
                >
                  Recommend a star
                </Link>
              </div>
            </CatalogueEmptyState>
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:gap-5 md:grid-cols-3 xl:grid-cols-4">
              {visible.map((talent, index) => (
                <TalentCard
                  key={talent.id}
                  talent={talent}
                  rank={showSpotlightRanks && index < 10 ? index + 1 : undefined}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function FilterGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="grid gap-1.5 border-b border-border/70 pb-4 last:border-0 last:pb-0">
      <legend className="mb-1 text-xs font-bold uppercase tracking-wider text-muted">{title}</legend>
      {children}
    </fieldset>
  );
}

function RadioPill({
  name,
  checked,
  label,
  icon,
  onChange,
}: {
  name: string;
  checked: boolean;
  label: string;
  icon?: React.ReactNode;
  onChange: () => void;
}) {
  return (
    <label className="flex cursor-pointer items-center gap-2.5 rounded-lg px-1 py-1 text-sm text-fg/90 hover:text-fg">
      <input
        type="radio"
        name={name}
        checked={checked}
        onChange={onChange}
        className="size-3.5 accent-[var(--brand)]"
      />
      <span className={cn("inline-flex items-center gap-1", checked && "font-semibold text-fg")}>
        {icon}
        {label}
      </span>
    </label>
  );
}
