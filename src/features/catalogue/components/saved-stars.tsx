"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  ChevronDown,
  Heart,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Star,
  Zap,
} from "lucide-react";
import { buttonClass, focusRing } from "@/components/ui/button";
import { TalentPortrait } from "@/components/shared/talent-portrait";
import type { CategorySlug, Talent } from "@/data/mock";
import { cn, formatPKR } from "@/lib/utils";
import { useFavorites } from "@/features/favorites/components/favorites-provider";
import { isNewCreator } from "../rating";
import { CatalogueEmptyState, CatalogueStat } from "./catalogue-ui";

type SortKey = "recent" | "price-asc" | "price-desc" | "rating";

const sortOptions: { value: SortKey; label: string }[] = [
  { value: "recent", label: "Recently saved" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
  { value: "rating", label: "Top rated" },
];

const chipClass =
  "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold transition";
const activeChip = "border-brand bg-brand text-white dark:text-slate-950";
const idleChip = "border-border bg-surface text-muted hover:border-brand/50 hover:text-fg";

export function SavedStars({ initial }: { initial: Talent[] }) {
  const [saved, setSaved] = useState(initial);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<CategorySlug | "all">("all");
  const [sort, setSort] = useState<SortKey>("recent");
  const [instantOnly, setInstantOnly] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const favorites = useFavorites();

  const categoryOptions = useMemo(() => {
    const seen = new Map<CategorySlug, string>();
    for (const talent of saved) {
      if (!seen.has(talent.category)) seen.set(talent.category, talent.categoryLabel);
    }
    return [...seen.entries()];
  }, [saved]);

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const filtered = saved.filter((talent) => {
      if (category !== "all" && talent.category !== category) return false;
      if (instantOnly && !talent.urgentAvailable) return false;
      if (!needle) return true;
      return `${talent.name} ${talent.categoryLabel}`.toLowerCase().includes(needle);
    });

    const sorted = [...filtered];
    if (sort === "price-asc") sorted.sort((a, b) => a.price - b.price);
    if (sort === "price-desc") sorted.sort((a, b) => b.price - a.price);
    if (sort === "rating") {
      sorted.sort((a, b) => Number(isNewCreator(a)) - Number(isNewCreator(b)) || b.rating - a.rating || b.reviewCount - a.reviewCount);
    }
    return sorted;
  }, [saved, query, category, sort, instantOnly]);

  const totals = useMemo(() => {
    const prices = saved.map((talent) => talent.price);
    return {
      count: saved.length,
      instant: saved.filter((talent) => talent.urgentAvailable).length,
      categories: new Set(saved.map((talent) => talent.category)).size,
      from: prices.length ? Math.min(...prices) : 0,
    };
  }, [saved]);

  const filtersActive = query.trim() !== "" || category !== "all" || instantOnly || sort !== "recent";

  async function remove(talent: Talent) {
    const before = saved;
    const next = saved.filter((item) => item.id !== talent.id);
    setSaved(next);
    if (category !== "all" && !next.some((item) => item.category === category)) {
      setCategory("all");
    }
    setAnnouncement(`${talent.name} removed from your favourites.`);
    const res = await favorites?.setSaved(talent.id, false);
    if (res && !res.ok) {
      setSaved(before);
      setAnnouncement(res.error);
    }
  }

  function resetFilters() {
    setQuery("");
    setCategory("all");
    setInstantOnly(false);
    setSort("recent");
  }

  return (
    <div>
      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <CatalogueStat label="Saved stars" value={totals.count} hint="In your shortlist" />
        <CatalogueStat label="Ready fast" value={totals.instant} hint="1-hour delivery" />
        <CatalogueStat label="Categories" value={totals.categories} hint="Mixed and matched" />
        <CatalogueStat label="Starting at" value={totals.from ? formatPKR(totals.from) : "-"} hint="Per video" />
      </div>

      <div className="mt-7 rounded-2xl border border-border bg-surface p-4 sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
            <label htmlFor="saved-search" className="sr-only">
              Search your favourites
            </label>
            <input
              id="saved-search"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search your favourites"
              autoComplete="off"
              className={cn(
                "h-10 w-full rounded-md border border-border bg-bg pl-9 pr-3 text-sm text-fg outline-none transition placeholder:text-muted focus:border-brand focus:ring-2 focus:ring-brand/25",
                focusRing,
              )}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setInstantOnly((value) => !value)}
              aria-pressed={instantOnly}
              className={cn(chipClass, instantOnly ? activeChip : idleChip, focusRing)}
            >
              <Zap className="size-3.5" aria-hidden />
              Instant only
            </button>

            <div className="relative">
              <SlidersHorizontal
                className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted"
                aria-hidden
              />
              <label htmlFor="saved-sort" className="sr-only">
                Sort favourites
              </label>
              <select
                id="saved-sort"
                value={sort}
                onChange={(event) => setSort(event.target.value as SortKey)}
                className="h-9 cursor-pointer appearance-none rounded-full border border-border bg-surface pl-8 pr-8 text-xs font-semibold text-fg outline-none transition hover:border-brand/50 focus:border-brand focus:ring-2 focus:ring-brand/25"
              >
                {sortOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted" aria-hidden />
            </div>
          </div>
        </div>

        <div className="mt-4 flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
          <button
            type="button"
            onClick={() => setCategory("all")}
            aria-pressed={category === "all"}
            className={cn(chipClass, category === "all" ? activeChip : idleChip, focusRing)}
          >
            All saved
            <span className={cn("tabular-nums", category === "all" ? "text-white/70 dark:text-slate-900/70" : "text-muted")}>
              {saved.length}
            </span>
          </button>
          {categoryOptions.map(([slug, label]) => {
            const count = saved.filter((talent) => talent.category === slug).length;
            return (
              <button
                key={slug}
                type="button"
                onClick={() => setCategory(slug)}
                aria-pressed={category === slug}
                className={cn(chipClass, category === slug ? activeChip : idleChip, focusRing)}
              >
                {label}
                <span className={cn("tabular-nums", category === slug ? "text-white/70 dark:text-slate-900/70" : "text-muted")}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3">
          <p className="text-xs text-muted">
            Showing <span className="font-semibold text-fg">{visible.length}</span> of {saved.length} saved stars
          </p>
          {filtersActive && (
            <button
              type="button"
              onClick={resetFilters}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-semibold text-muted transition hover:text-brand",
                focusRing,
              )}
            >
              <RotateCcw className="size-3.5" aria-hidden />
              Clear filters
            </button>
          )}
        </div>
      </div>

      {saved.length === 0 ? (
        <CatalogueEmptyState
          icon={Heart}
          title="Your favourites are empty"
          body="Tap the heart on a star to keep them here. It's the easiest way to build a shortlist before you decide."
          className="mt-6"
        >
          <Link href="/browse" className={buttonClass("primary")}>
            Browse creators
            <ArrowRight className="size-4" aria-hidden />
          </Link>
        </CatalogueEmptyState>
      ) : visible.length === 0 ? (
        <CatalogueEmptyState
          icon={Search}
          title="No saved stars match"
          body="Try a different category, loosen the instant filter, or search for another name."
          className="mt-6"
        >
          <button type="button" onClick={resetFilters} className={buttonClass("outline")}>
            <RotateCcw className="size-4" aria-hidden />
            Clear filters
          </button>
        </CatalogueEmptyState>
      ) : (
        <ul className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
          {visible.map((talent) => (
            <li key={talent.id}>
              <SavedStarCard talent={talent} onRemove={remove} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function SavedStarCard({ talent, onRemove }: { talent: Talent; onRemove: (talent: Talent) => void }) {
  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-sm transition duration-300 hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-lg hover:shadow-brand/10 motion-reduce:hover:translate-y-0">
      <div className="relative aspect-[4/5] overflow-hidden bg-surface-2">
        <Link href={`/t/${talent.slug}`} className="absolute inset-0 block">
          <TalentPortrait
            src={talent.avatarUrl}
            alt={talent.name}
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 280px"
            className="transition duration-500 group-hover:scale-105"
          />
          <span className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/5 to-transparent" aria-hidden />
          {talent.urgentAvailable && (
            <span className="absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-black/60 px-2 py-1 text-[10px] font-semibold text-gold backdrop-blur">
              <Zap className="size-3" aria-hidden />
              1hr delivery
            </span>
          )}
          <span className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1 rounded-full bg-black/55 px-2 py-1 text-[10px] font-semibold text-white backdrop-blur">
            {isNewCreator(talent) ? (
              "New"
            ) : (
              <>
                <Star className="size-3 fill-gold text-gold" aria-hidden />
                {talent.rating.toFixed(1)} ({talent.reviewCount})
              </>
            )}
          </span>
        </Link>

        <button
          type="button"
          onClick={() => onRemove(talent)}
          aria-label={`Remove ${talent.name} from favourites`}
          className={cn(
            "absolute right-2.5 top-2.5 grid size-9 place-items-center rounded-full bg-white/90 text-rose-600 shadow-sm backdrop-blur transition hover:scale-105 hover:bg-white",
            focusRing,
          )}
        >
          <Heart className="size-4 fill-current" aria-hidden />
        </button>
      </div>

      <div className="flex flex-1 flex-col p-3.5">
        <Link
          href={`/t/${talent.slug}`}
          className={cn("inline-flex min-w-0 items-center gap-1 font-semibold text-fg transition hover:text-brand", focusRing)}
        >
          <span className="truncate">{talent.name}</span>
          {talent.verified && <BadgeCheck className="size-4 shrink-0 text-brand" aria-label="Verified" />}
        </Link>
        <p className="mt-0.5 text-xs text-muted">
          {talent.categoryLabel} · Ready in {talent.deliveryHours}h
        </p>

        <div className="mt-auto flex items-center justify-between gap-2 pt-3">
          <span className="text-sm font-bold text-fg">{formatPKR(talent.price)}</span>
          <Link
            href={`/book/${talent.slug}`}
            className={buttonClass("primary", "size-8 shrink-0 gap-1 px-0 text-xs sm:w-auto sm:px-3")}
            aria-label={`Book ${talent.name}`}
          >
            <span className="hidden sm:inline">Book</span>
            <ArrowRight className="size-3.5" aria-hidden />
          </Link>
        </div>
      </div>
    </article>
  );
}
