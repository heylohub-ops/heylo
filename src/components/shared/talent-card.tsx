import Image from "next/image";
import Link from "next/link";
import { BadgeCheck, Heart, Play, Star, Zap } from "lucide-react";
import type { Talent } from "@/data/mock";
import { cn, formatPKR } from "@/lib/utils";

/** Portrait talent card used in Top 10, browse and search results. */
export function TalentCard({
  talent,
  rank,
  className,
}: {
  talent: Talent;
  rank?: number;
  className?: string;
}) {
  return (
    <Link href={`/t/${talent.slug}`} className={cn("group block w-full", className)}>
      <div className="relative aspect-[4/5] overflow-hidden rounded-2xl border border-border bg-surface-2 shadow-sm">
        <Image
          src={talent.avatarUrl}
          alt={talent.name}
          fill
          sizes="(max-width: 640px) 60vw, 240px"
          className="object-cover transition duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
        {talent.urgentAvailable && (
          <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-black/60 px-2 py-1 text-[10px] font-semibold text-gold backdrop-blur">
            <Zap className="size-3" aria-hidden /> 1hr delivery
          </span>
        )}
        <span className="absolute right-2 top-2 grid size-8 place-items-center rounded-full bg-black/50 text-white backdrop-blur">
          <Heart className="size-4" aria-hidden />
        </span>
        <span className="absolute bottom-3 right-3 grid size-9 place-items-center rounded-full bg-white/90 text-black transition group-hover:bg-brand group-hover:text-white dark:group-hover:text-slate-950">
          <Play className="size-4 fill-current" aria-hidden />
        </span>
      </div>

      <div className="mt-3 space-y-1 px-0.5">
        <div className="flex items-start justify-between gap-2">
          <p className="flex min-w-0 items-center gap-1 font-semibold text-fg">
            <span className="truncate">{talent.name}</span>
            {talent.verified && <BadgeCheck className="size-4 shrink-0 text-brand" aria-label="Verified" />}
          </p>
          {rank !== undefined && (
            <span
              aria-label={`Spotlight rank ${rank}`}
              className="inline-flex shrink-0 items-center rounded-full border border-brand/25 bg-brand-soft/60 px-2 py-0.5 text-[11px] font-bold text-brand"
            >
              #{rank.toString().padStart(2, "0")}
            </span>
          )}
        </div>
        <p className="text-xs text-muted">{talent.categoryLabel} · Personal video</p>
        <div className="flex items-center justify-between text-sm">
          <span className="font-semibold text-fg">{formatPKR(talent.price)}</span>
          <span className="inline-flex items-center gap-1 text-xs text-muted">
            <Star className="size-3.5 fill-gold text-gold" aria-hidden />
            {talent.rating.toFixed(1)} ({talent.reviewCount})
          </span>
        </div>
      </div>
    </Link>
  );
}
