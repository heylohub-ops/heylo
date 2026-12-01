import { useId } from "react";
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
  const strokeGradId = useId();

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
        {rank !== undefined && (
          <span
            aria-label={`Spotlight rank ${rank}`}
            className="pointer-events-none absolute bottom-2.5 left-2.5 inline-flex h-10 w-[72px] -rotate-3 items-center justify-center drop-shadow-[0_4px_10px_rgba(0,0,0,0.45)] transition-transform duration-300 group-hover:rotate-0 group-hover:scale-105"
          >
            <svg
              viewBox="0 0 120 52"
              fill="none"
              aria-hidden
              className="absolute inset-0 size-full"
            >
              <defs>
                <linearGradient id={strokeGradId} x1="0%" y1="50%" x2="100%" y2="50%">
                  <stop offset="0%" stopColor="#1d4ed8" />
                  <stop offset="55%" stopColor="#2563eb" />
                  <stop offset="100%" stopColor="#38bdf8" />
                </linearGradient>
              </defs>
              <path
                d="M10 16C26 11 54 8 88 10C99 11 108 9 115 12L106 16L118 19C112 22 109 24 116 27L104 31L114 35C103 38 92 41 72 42C46 44 24 42 8 40L16 35L4 32C11 29 14 27 6 24L17 20Z"
                fill={`url(#${strokeGradId})`}
              />
              <path
                d="M24 7C48 4 78 5 102 8C84 8 52 8 24 7Z"
                fill={`url(#${strokeGradId})`}
                opacity="0.55"
              />
              <path
                d="M18 45C44 47 76 46 98 42C74 44 42 44 18 45Z"
                fill={`url(#${strokeGradId})`}
                opacity="0.5"
              />
            </svg>
            <span className="relative z-10 text-lg font-black italic leading-none tracking-tight text-white tabular-nums drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)]">
              {rank.toString().padStart(2, "0")}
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
