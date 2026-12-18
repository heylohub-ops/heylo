import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowDown, ArrowRight, BadgeCheck, Star, Zap } from "lucide-react";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { Container } from "@/components/shared/container";
import { SectionHeading } from "@/components/shared/section-heading";
import { buttonClass } from "@/components/ui/button";
import { categoryProfiles, getCategoryStats } from "@/data/catalogue";
import {
  getCatalogueTalents,
  getCatalogueTalentsForCategory,
  getPublicCategories,
  getPublicCategoryProfile,
} from "@/features/catalogue/queries";
import { cn, formatPKR } from "@/lib/utils";
import { CategoryIcon, categoryTone } from "@/features/catalogue/components/category-icon";
import { CategoryTalentGrid } from "@/features/catalogue/components/category-grid";
import { CatalogueStat } from "@/features/catalogue/components/catalogue-ui";

type CategoryPageProps = { params: Promise<{ category: string }> };

// Every category is known at build time, so each slug is prerendered. The layout reads the session
// cookie for the navbar account menu (behind Suspense), so the route can't use ensureStatic = "navigation".
export function generateStaticParams() {
  return categoryProfiles.map((category) => ({ category: category.slug }));
}

export async function generateMetadata({ params }: CategoryPageProps): Promise<Metadata> {
  const { category } = await params;
  const profile = await getPublicCategoryProfile(category);
  if (!profile) return { title: "Category not found | HEYLO" };

  return {
    title: `${profile.name} | HEYLO`,
    description: profile.description,
  };
}

export default async function CategoryPage({ params }: CategoryPageProps) {
  const { category } = await params;
  const [profile, allCategories, allTalents] = await Promise.all([
    getPublicCategoryProfile(category),
    getPublicCategories(),
    getCatalogueTalents(),
  ]);
  if (!profile) notFound();

  const list = await getCatalogueTalentsForCategory(profile.slug);
  const stats = getCategoryStats(profile.slug, list);
  const tone = categoryTone[profile.tone];
  const others = allCategories.filter((item) => item.slug !== profile.slug).slice(0, 3);

  return (
    <>
      <section className="relative overflow-hidden border-b border-border/60">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-gradient-to-br from-brand/10 via-bg to-bg"
        />
        <div
          aria-hidden
          className={cn(
            "pointer-events-none absolute -right-24 -top-24 size-80 rounded-full blur-3xl",
            tone.glow,
          )}
        />
        <Container className="relative py-9 sm:py-12">
          <Breadcrumbs
            items={[
              { label: "Home", href: "/" },
              { label: "Categories", href: "/categories" },
              { label: profile.name },
            ]}
          />

          <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,0.65fr)] lg:items-center">
            <div>
              <span className={cn("grid size-12 place-items-center rounded-2xl border border-border shadow-sm", tone.soft)}>
                <CategoryIcon name={profile.icon} className={cn("size-6", tone.icon)} />
              </span>

              <h1 className="mt-4 text-4xl font-extrabold tracking-tight text-fg sm:text-5xl">{profile.name}</h1>
              <p className="mt-2 text-lg font-medium text-fg/80">{profile.tagline}</p>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">{profile.description}</p>

              <ul className="mt-4 flex flex-wrap gap-2">
                {profile.occasions.map((occasion) => (
                  <li
                    key={occasion}
                    className="rounded-full border border-border bg-surface px-3 py-1 text-xs font-medium text-muted"
                  >
                    {occasion}
                  </li>
                ))}
              </ul>

              <div className="mt-6 flex flex-wrap gap-2">
                <Link href="#stars" className={buttonClass("primary")}>
                  Meet the stars
                  <ArrowDown className="size-4" aria-hidden />
                </Link>
                <Link href="/categories" className={buttonClass("outline")}>
                  All categories
                </Link>
              </div>
            </div>

            <div className="relative mx-auto w-full max-w-sm lg:mx-0 lg:justify-self-end">
              <div className="relative aspect-[4/3] overflow-hidden rounded-3xl border border-border bg-surface shadow-xl shadow-brand/10">
                <Image
                  src={profile.image}
                  alt=""
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 380px"
                  className="object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" aria-hidden />
                <div className="absolute inset-x-4 bottom-4 flex items-end justify-between gap-3 text-white">
                  <div>
                    <p className="text-xs font-medium text-white/75">{stats.stars > 0 ? "Starting at" : "Status"}</p>
                    <p className="text-xl font-extrabold">
                      {stats.stars > 0 ? formatPKR(stats.fromPrice) : "Coming soon"}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-black/45 px-2.5 py-1 text-[11px] font-semibold backdrop-blur">
                    <Star className="size-3 fill-gold text-gold" aria-hidden />
                    {stats.stars} stars
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <CatalogueStat label="Stars" value={stats.stars} hint={`In ${profile.name}`} />
            <CatalogueStat
              label="From"
              value={stats.stars > 0 ? formatPKR(stats.fromPrice) : "—"}
              hint={stats.stars > 0 ? "Per personal video" : "Creators joining soon"}
            />
            <CatalogueStat
              label="Avg rating"
              value={stats.stars > 0 ? stats.avgRating.toFixed(1) : "—"}
              hint="Verified reviews"
            />
            <CatalogueStat label="Instant" value={stats.instant} hint="1hr delivery" />
          </div>
        </Container>
      </section>

      <nav aria-label="Categories" className="border-b border-border/60 bg-surface-2/30">
        <Container className="py-3.5">
          <div className="no-scrollbar flex gap-2 overflow-x-auto pb-0.5">
            <Link
              href="/categories"
              className="inline-flex h-9 shrink-0 items-center rounded-full border border-border bg-surface px-3.5 text-xs font-semibold text-muted transition hover:border-brand/50 hover:text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
            >
              All categories
            </Link>
            {allCategories.map((item) => {
              const active = item.slug === profile.slug;
              return (
                <Link
                  key={item.slug}
                  href={`/c/${item.slug}`}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-bg",
                    active
                      ? "border-brand bg-brand text-white dark:text-slate-950"
                      : "border-border bg-surface text-muted hover:border-brand/50 hover:text-fg",
                  )}
                >
                  <CategoryIcon name={item.icon} className="size-3.5" />
                  {item.name}
                </Link>
              );
            })}
          </div>
        </Container>
      </nav>

      <section id="stars" aria-labelledby="category-stars" className="scroll-mt-24 py-9 sm:py-12">
        <Container>
          <SectionHeading
            title={<span id="category-stars">{profile.name} on HEYLO</span>}
            subtitle="Pick a star, tell them about your moment, and let them do the rest."
            action={
              <p className="inline-flex items-center gap-1.5 text-sm text-muted">
                <BadgeCheck className="size-4 text-brand" aria-hidden />
                <span className="font-semibold text-fg">{stats.stars}</span> hand-reviewed stars
              </p>
            }
          />
          <CategoryTalentGrid talents={list} categoryName={profile.name} />
        </Container>
      </section>

      <section className="pb-10 sm:pb-14">
        <Container>
          <div className="rounded-2xl border border-border bg-surface p-5 sm:p-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 className="text-xl font-extrabold tracking-tight text-fg">Keep exploring</h2>
                <p className="mt-1 text-sm text-muted">
                  {allCategories.length} categories and {allTalents.length} stars. There&apos;s more than one way
                  to make their day.
                </p>
              </div>
              <Link href="/categories" className={buttonClass("outline", "shrink-0")}>
                All categories
                <ArrowRight className="size-4" aria-hidden />
              </Link>
            </div>

            <ul className="mt-5 grid gap-2.5 sm:grid-cols-3">
              {others.map((item) => {
                const otherTone = categoryTone[item.tone];
                const otherStats = getCategoryStats(
                  item.slug,
                  allTalents.filter((t) => t.category === item.slug),
                );
                return (
                  <li key={item.slug}>
                    <Link
                      href={`/c/${item.slug}`}
                      className="group flex items-center gap-3 rounded-xl border border-border bg-surface-2/50 p-3 transition hover:border-brand/40 hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
                    >
                      <span className={cn("grid size-10 shrink-0 place-items-center rounded-xl", otherTone.soft)}>
                        <CategoryIcon name={item.icon} className={cn("size-5", otherTone.icon)} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-fg">{item.name}</span>
                        <span className="mt-0.5 flex items-center gap-2 text-xs text-muted">
                          {otherStats.stars} stars
                          {otherStats.instant > 0 && (
                            <>
                              <span aria-hidden>·</span>
                              <span className="inline-flex items-center gap-0.5 text-gold">
                                <Zap className="size-3" aria-hidden />
                                {otherStats.instant}
                              </span>
                            </>
                          )}
                        </span>
                      </span>
                      <ArrowRight className="size-4 shrink-0 text-muted transition group-hover:translate-x-0.5 group-hover:text-brand" aria-hidden />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        </Container>
      </section>
    </>
  );
}
