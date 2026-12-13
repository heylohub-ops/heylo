import Link from "next/link";
import { BadgeCheck, Play, Star, Zap } from "lucide-react";
import { TalentPortrait } from "@/components/shared/talent-portrait";
import type { Talent } from "@/data/mock";
import { isNewCreator } from "@/features/catalogue/rating";
import { FavoriteButton } from "@/features/favorites/components/favorite-button";
import { cn, formatServicePrice } from "@/lib/utils";

/**
 * Portrait talent card used in Top 10, browse and search results. The heart is a sibling of the
 * link (not inside it), so it can be a real button.
 */
export function TalentCard({ talent, rank, className }: { talent: Talent; rank?: number; className?: string }) {
  return (
    <div className={cn("group relative w-full", className)}>
      <Link href={`/t/${talent.slug}`} className="block w-full">
        <div className="relative aspect-[4/5] overflow-hidden rounded-2xl border border-border bg-surface-2 shadow-sm">
          <TalentPortrait
            src={talent.avatarUrl}
            alt={talent.name}
            sizes="(max-width: 640px) 60vw, 240px"
            className="transition duration-500 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
          {talent.urgentAvailable && (
            <span
              className={cn(
                "absolute inline-flex items-center gap-1 rounded-full bg-black/60 px-2 py-1 text-[10px] font-semibold text-gold backdrop-blur",
                rank !== undefined ? "bottom-3 left-2.5" : "left-2.5 top-2.5",
              )}
            >
              <Zap className="size-3" aria-hidden /> 1hr delivery
            </span>
          )}
          {rank !== undefined && (
            <span
              aria-label={`Spotlight rank ${rank}`}
              className="pointer-events-none absolute left-3 top-0 z-10 inline-flex h-11 w-[34px] items-center justify-center drop-shadow-[0_6px_12px_rgba(0,0,0,0.45)] transition-transform duration-300 group-hover:translate-y-0.5"
            >
              <svg viewBox="0 0 36 48" fill="none" aria-hidden className="absolute inset-0 size-full">
                <path
                  d="M0.5 0.5H35.5V47.1L18 38.6L0.5 47.1V0.5Z"
                  fill="rgba(10, 15, 28, 0.86)"
                  stroke={rank <= 3 ? "rgba(251, 191, 36, 0.6)" : "rgba(255, 255, 255, 0.22)"}
                  strokeWidth="1"
                />
                <rect x="0" y="0" width="36" height="3.5" fill={rank <= 3 ? "#f59e0b" : "#3b82f6"} />
              </svg>
              <span className="relative z-10 flex items-baseline gap-[1px] pb-1.5 leading-none text-white tabular-nums">
                <span className={cn("text-[10px] font-bold", rank <= 3 ? "text-amber-400" : "text-sky-400")}>#</span>
                <span className="text-[15px] font-black tracking-tight">{rank}</span>
              </span>
            </span>
          )}
          <span className="absolute bottom-3 right-3 grid size-9 place-items-center rounded-full bg-white/90 text-black transition group-hover:bg-brand group-hover:text-white dark:group-hover:text-slate-950">
            <Play className="size-4 fill-current" aria-hidden />
          </span>
        </div>

        <div className="mt-3 space-y-1 px-0.5">
          <p className="flex min-w-0 items-center gap-1 font-semibold text-fg">
            <span className="truncate">{talent.name}</span>
            {talent.verified && <BadgeCheck className="size-4 shrink-0 text-brand" aria-label="Verified" />}
          </p>
          <p className="text-xs text-muted">
            {talent.categoryLabel} · {talent.demo ? "Demo profile" : "Personal video"}
          </p>
          <div className="flex items-center justify-between text-sm">
            <span className={talent.hasServices !== false ? "font-semibold text-fg" : "text-xs font-medium text-muted"}>
              {formatServicePrice(talent.price, talent.hasServices !== false)}
            </span>
            {isNewCreator(talent) ? (
              <span className="inline-flex items-center rounded-full border border-brand/30 bg-brand-soft px-2 py-0.5 text-[11px] font-semibold text-brand">
                New
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-xs text-muted">
                <Star className="size-3.5 fill-gold text-gold" aria-hidden />
                {talent.rating.toFixed(1)} ({talent.reviewCount})
              </span>
            )}
          </div>
        </div>
      </Link>
      <FavoriteButton talentId={talent.id} talentName={talent.name} className="absolute right-2.5 top-2.5 z-10" />
    </div>
  );
}
