"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ChevronDown, RotateCcw, Search, SlidersHorizontal, Zap } from "lucide-react";
import { TalentCard } from "@/components/shared/talent-card";
import { buttonClass, focusRing } from "@/components/ui/button";
import type { Talent } from "@/data/mock";
import { cn } from "@/lib/utils";
import { isNewCreator } from "../rating";
import { CatalogueEmptyState } from "./catalogue-ui";

type SortKey = "featured" | "price-asc" | "price-desc" | "rating";

const sortOptions: { value: SortKey; label: string }[] = [
  { value: "featured", label: "Featured first" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
  { value: "rating", label: "Top rated" },
];

export function CategoryTalentGrid({
  talents,
  categoryName,
}: {
  talents: Talent[];
  categoryName: string;
}) {
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortKey>("featured");
  const [instantOnly, setInstantOnly] = useState(false);

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const filtered = talents.filter((talent) => {
      if (instantOnly && !talent.urgentAvailable) return false;
      if (!needle) return true;
      return talent.name.toLowerCase().includes(needle);
    });

    const sorted = [...filtered];
    if (sort === "price-asc") {
      sorted.sort((a, b) => (a.hasServices === false ? Number.MAX_SAFE_INTEGER : a.price) - (b.hasServices === false ? Number.MAX_SAFE_INTEGER : b.price));
    }
    if (sort === "price-desc") sorted.sort((a, b) => b.price - a.price);
    if (sort === "rating") {
      sorted.sort((a, b) => Number(isNewCreator(a)) - Number(isNewCreator(b)) || b.rating - a.rating || b.reviewCount - a.reviewCount);
    }
    return sorted;
  }, [talents, query, sort, instantOnly]);

  const filtersActive = query.trim() !== "" || instantOnly || sort !== "featured";

  function reset() {
    setQuery("");
    setInstantOnly(false);
    setSort("featured");
  }

  return (
    <div>
      <div className="rounded-2xl border border-border bg-surface p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
            <label htmlFor="category-search" className="sr-only">
              Search {categoryName}
            </label>
            <input
              id="category-search"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={`Search ${categoryName.toLowerCase()} by name`}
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
              className={cn(
                "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold transition",
                instantOnly
                  ? "border-brand bg-brand text-white dark:text-slate-950"
                  : "border-border bg-surface text-muted hover:border-brand/50 hover:text-fg",
                focusRing,
              )}
            >
              <Zap className="size-3.5" aria-hidden />
              Instant only
            </button>

            <div className="relative">
              <SlidersHorizontal
                className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted"
                aria-hidden
              />
              <label htmlFor="category-sort" className="sr-only">
                Sort stars
              </label>
              <select
                id="category-sort"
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

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3">
          <p className="text-xs text-muted">
            Showing <span className="font-semibold text-fg">{visible.length}</span> of {talents.length} stars
          </p>
          {filtersActive && (
            <button
              type="button"
              onClick={reset}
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

      {visible.length === 0 ? (
        <CatalogueEmptyState
          icon={Search}
          title="No stars match"
          body="Try a different name, or turn off the instant filter to see everyone in this category."
          className="mt-6"
        >
          <button type="button" onClick={reset} className={buttonClass("outline")}>
            <RotateCcw className="size-4" aria-hidden />
            Clear filters
          </button>
          <Link href="/categories" className={buttonClass("primary")}>
            Try another category
          </Link>
        </CatalogueEmptyState>
      ) : (
        <ul className="mt-6 grid grid-cols-2 gap-x-3 gap-y-6 sm:gap-x-5 sm:gap-y-8 lg:grid-cols-4">
          {visible.map((talent) => (
            <li key={talent.id}>
              <TalentCard talent={talent} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
