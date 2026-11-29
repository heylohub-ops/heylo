import Image from "next/image";
import Link from "next/link";
import { BadgeCheck, Play, Star } from "lucide-react";
import type { Talent } from "@/data/mock";
import { cn, formatPKR } from "@/lib/utils";

/** Marketplace talent card with a clear photo, price and rating. */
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
    <Link
      href={`/t/${talent.slug}`}
      className={cn("group block w-full overflow-hidden rounded-xl border border-border bg-surface shadow-sm transition hover:-translate-y-0.5 hover:shadow-md", className)}
    >
      <div className="relative aspect-[4/5] bg-surface-2">
        <Image
          src={talent.avatarUrl}
          alt={talent.name}
          fill
          priority={rank === 1}
          loading={rank === 1 ? "eager" : undefined}
          sizes="(max-width: 640px) 60vw, 240px"
          className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
        {rank !== undefined && (
          <span className="absolute left-3 top-3 grid size-7 place-items-center rounded-full bg-brand text-xs font-bold text-white dark:text-slate-950">
            {rank}
          </span>
        )}
        <span className="absolute bottom-3 right-3 grid size-9 place-items-center rounded-full bg-surface text-brand shadow-sm transition group-hover:bg-brand group-hover:text-white dark:group-hover:text-slate-950">
          <Play className="size-4 fill-current" aria-hidden />
        </span>
      </div>

      <div className="p-3">
        <p className="flex items-center gap-1 truncate font-bold text-fg">
          {talent.name}
          {talent.verified && <BadgeCheck className="size-4 shrink-0 text-brand" aria-label="Verified" />}
        </p>
        <p className="mt-0.5 text-xs text-muted">
          {talent.categoryLabel}
          {talent.urgentAvailable && " · Fast delivery"}
        </p>
        <div className="mt-2 flex items-center justify-between gap-2 border-t border-border pt-2">
          <span className="text-sm font-bold text-fg">{formatPKR(talent.price)}</span>
          <span className="inline-flex items-center gap-1 text-xs text-muted">
            <Star className="size-3.5 fill-gold text-gold" aria-hidden />
            {talent.rating.toFixed(1)} ({talent.reviewCount})
          </span>
        </div>
      </div>
    </Link>
  );
}
