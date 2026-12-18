import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BadgeCheck } from "lucide-react";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { Container } from "@/components/shared/container";
import { SearchForm } from "@/components/shared/search-form";
import { buttonClass } from "@/components/ui/button";
import { CategoriesExplorer } from "@/features/catalogue/components/categories-explorer";
import { CatalogueStat } from "@/features/catalogue/components/catalogue-ui";
import { getCatalogueTalents, getPublicCategories } from "@/features/catalogue/queries";

export const metadata: Metadata = {
  title: "Categories | HEYLO",
  description:
    "Browse actors, creators, singers, cricketers, comedians, sports stars, hosts and financial gurus for a personalised video message.",
};

export default async function CategoriesPage() {
  const [talents, categoryProfiles] = await Promise.all([getCatalogueTalents(), getPublicCategories()]);
  const categoryItems = categoryProfiles.map((profile) => {
    const list = talents.filter((t) => t.category === profile.slug);
    const priced = list.filter((t) => t.hasServices !== false);
    const totalReviews = list.reduce((sum, t) => sum + t.reviewCount, 0);
    const avgRating = totalReviews
      ? Number((list.reduce((sum, t) => sum + t.rating * t.reviewCount, 0) / totalReviews).toFixed(1))
      : list.length
        ? Number((list.reduce((sum, t) => sum + t.rating, 0) / list.length).toFixed(1))
        : 0;
    return {
      profile,
      stats: {
        stars: list.length,
        fromPrice: priced.length ? Math.min(...priced.map((t) => t.price)) : 0,
        avgRating,
        instant: list.filter((t) => t.urgentAvailable).length,
      },
    };
  });
  const totalInstant = talents.filter((t) => t.urgentAvailable).length;

  return (
    <>
      <section className="relative overflow-hidden border-b border-border/60 bg-surface-2/40">
        <div
          aria-hidden
          className="pointer-events-none absolute -left-28 -top-24 size-80 rounded-full bg-brand/15 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute right-0 top-10 size-72 rounded-full bg-accent/10 blur-3xl"
        />
        <Container className="relative py-10 sm:py-14">
          <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Categories" }]} />

          <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)] lg:items-end">
            <div>
              <h1 className="max-w-2xl text-4xl font-extrabold tracking-tight text-fg sm:text-5xl">
                Find your <span className="text-gradient">kind of star.</span>
              </h1>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
                Actors, creators, singers, athletes and more. Pick a world, meet the faces in it, and send something
                they will keep forever.
              </p>

              <SearchForm id="categories-search" className="mt-5 max-w-xl" placeholder="Search every category" />

              <div className="mt-4 flex flex-wrap items-center gap-2">
                <Link href="/account/favourites" className={buttonClass("outline", "h-9 text-xs")}>
                  View your favourites
                </Link>
                <Link href="/how-it-works" className={buttonClass("primary", "h-9 text-xs")}>
                  How HEYLO works
                  <ArrowRight className="size-3.5" aria-hidden />
                </Link>
              </div>
            </div>

            <div>
              <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
                <CatalogueStat label="Categories" value={categoryProfiles.length} hint="To explore" />
                <CatalogueStat label="Stars" value={talents.length} hint="Verified profiles" />
                <CatalogueStat label="Instant" value={totalInstant} hint="1hr ready" />
              </div>
              <p className="mt-3 inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1.5 text-xs font-medium text-muted">
                <BadgeCheck className="size-4 text-brand" aria-hidden />
                Every star is reviewed before going live
              </p>
            </div>
          </div>
        </Container>
      </section>

      <section aria-labelledby="all-categories" className="py-9 sm:py-12">
        <Container>
          <CategoriesExplorer categories={categoryItems} talents={talents} />
        </Container>
      </section>

      <section className="pb-10 sm:pb-14">
        <Container>
          <div className="relative overflow-hidden rounded-3xl border border-brand/20 bg-brand px-6 py-9 text-white shadow-sm dark:text-slate-950 sm:px-10 sm:py-11">
            <div
              aria-hidden
              className="pointer-events-none absolute -right-12 -top-16 size-56 rounded-full bg-white/15 blur-3xl"
            />
            <div
              aria-hidden
              className="pointer-events-none absolute -bottom-20 left-1/3 size-56 rounded-full bg-accent/25 blur-3xl"
            />
            <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Save a few. Decide later.</h2>
                <p className="mt-2 max-w-xl text-sm leading-relaxed text-white/80 dark:text-slate-900/75">
                  Tap the heart on any star to keep them in your favourites. We&apos;ll hold their price, delivery
                  window and instant availability right there for you.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Link
                  href="/account/favourites"
                  className="inline-flex h-10 items-center gap-1.5 rounded-md bg-white px-4 text-sm font-bold text-brand transition hover:bg-white/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-brand dark:focus-visible:ring-slate-950"
                >
                  View favourites
                  <ArrowRight className="size-4" aria-hidden />
                </Link>
                <Link
                  href="/how-it-works"
                  className="inline-flex h-10 items-center rounded-md border border-white/30 px-4 text-sm font-semibold text-white transition hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-brand dark:border-slate-950/20 dark:text-slate-950 dark:focus-visible:ring-slate-950"
                >
                  See how it works
                </Link>
              </div>
            </div>
          </div>
        </Container>
      </section>
    </>
  );
}
