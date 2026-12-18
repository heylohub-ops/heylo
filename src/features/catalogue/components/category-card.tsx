import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Star } from "lucide-react";
import { cn, formatPKR } from "@/lib/utils";
import type { CategoryProfile } from "@/data/catalogue";
import { CategoryIcon, categoryTone } from "./category-icon";

const focusRing =
  "outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-bg";

export function CategoryCard({
  category,
  stats,
  featured = false,
  priority = false,
}: {
  category: CategoryProfile;
  stats: { stars: number; fromPrice: number; avgRating: number; instant: number };
  featured?: boolean;
  priority?: boolean;
}) {
  const tone = categoryTone[category.tone];

  return (
    <Link
      href={`/c/${category.slug}`}
      className={cn(
        "group relative flex overflow-hidden rounded-2xl border border-border bg-surface shadow-sm transition duration-300",
        "hover:-translate-y-1 hover:border-brand/40 hover:shadow-xl hover:shadow-brand/10 motion-reduce:hover:translate-y-0",
        cn(focusRing),
        featured ? "min-h-[340px] sm:min-h-[380px]" : "min-h-[280px]",
      )}
    >
      <Image
        src={category.image}
        alt=""
        fill
        priority={priority}
        sizes={featured ? "(max-width: 640px) 100vw, (max-width: 1024px) 100vw, 66vw" : "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"}
        className="object-cover transition duration-700 group-hover:scale-105"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-black/5" />
      <div
        className={cn(
          "pointer-events-none absolute -right-10 -top-10 size-40 rounded-full blur-2xl transition duration-500 group-hover:opacity-80",
          tone.glow,
        )}
        aria-hidden
      />

      <div className="relative z-10 flex w-full flex-col p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <span className="grid size-11 place-items-center rounded-full bg-white/90 shadow-sm backdrop-blur">
            <CategoryIcon name={category.icon} className={cn("size-5", tone.icon)} />
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-black/45 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur">
            <Star className="size-3 fill-gold text-gold" aria-hidden />
            {stats.stars} {stats.stars === 1 ? "star" : "stars"}
          </span>
        </div>

        <div className="mt-auto pt-8 text-white">
          {featured && (
            <span className="mb-2 inline-flex rounded-full border border-white/25 bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-white backdrop-blur">
              Most booked
            </span>
          )}
          <h3 className={cn("font-extrabold tracking-tight", featured ? "text-2xl sm:text-3xl" : "text-xl")}>
            {category.name}
          </h3>
          <p className="mt-1 text-sm font-medium text-white/80">{category.tagline}</p>
          {featured && (
            <p className="mt-2 hidden max-w-md text-sm leading-relaxed text-white/70 sm:block">
              {category.description}
            </p>
          )}

          <div className="mt-4 flex flex-wrap items-center gap-2 text-[11px] text-white/70">
            {category.occasions.slice(0, featured ? 3 : 2).map((occasion) => (
              <span key={occasion} className="rounded-full border border-white/20 bg-white/5 px-2 py-0.5 backdrop-blur">
                {occasion}
              </span>
            ))}
          </div>

          <div className="mt-5 flex items-center justify-between gap-3 border-t border-white/15 pt-4">
            <p className="text-xs text-white/70">
              {stats.stars > 0 ? (
                <>
                  From <span className="font-bold text-white">{formatPKR(stats.fromPrice)}</span>
                </>
              ) : (
                <span className="font-semibold text-white/85">Creators joining soon</span>
              )}
            </p>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-white">
              Explore category
              <ArrowUpRight className="size-4 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden />
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}
