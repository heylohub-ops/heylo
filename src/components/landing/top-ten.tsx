"use client";

// Client component only for the desktop ‹ › scroll buttons. Kept in one file because
// this section owns a single module; the cards themselves are static.
import { useRef } from "react";
import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { Container } from "@/components/shared/container";
import { SectionHeading } from "@/components/shared/section-heading";
import { TalentCard } from "@/components/shared/talent-card";
import { topTen } from "@/data/mock";
import { cn } from "@/lib/utils";

const focusRing =
  "outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-bg";

export function TopTen() {
  const trackRef = useRef<HTMLOListElement>(null);

  const scroll = (dir: 1 | -1) => {
    const track = trackRef.current;
    if (!track) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    track.scrollBy({ left: dir * track.clientWidth * 0.8, behavior: reduce ? "auto" : "smooth" });
  };

  return (
    <section
      id="spotlight"
      aria-labelledby="spotlight-title"
      className="scroll-mt-20 border-y border-border/60 bg-surface-2/25 py-9 sm:py-12"
    >
      <Container>
        <SectionHeading
          title={<span id="spotlight-title">Spotlight Stars</span>}
          subtitle="Make someone's moments unforgettable."
          action={
            <Link
              href="/browse"
              className={cn(
                "inline-flex shrink-0 items-center gap-1.5 self-start rounded-md text-sm font-medium text-fg transition hover:text-brand sm:self-auto",
                focusRing,
              )}
            >
              Explore all stars <ArrowRight className="size-4" aria-hidden />
            </Link>
          }
        />

        <ol
          ref={trackRef}
          aria-label="Spotlight stars"
          className="no-scrollbar -mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-3 sm:-mx-6 sm:scroll-px-6 sm:px-6 lg:mx-0 lg:scroll-px-0 lg:px-0"
        >
          {topTen.slice(0, 10).map((talent, i) => {
            const rank = i + 1;
            return (
              <li
                key={talent.id}
                className={cn(
                  "group relative w-[78vw] max-w-[300px] shrink-0 snap-start sm:w-[270px]",
                  rank === 10 ? "pl-[4.5rem]" : "pl-12",
                )}
              >
                {/* Decorative rank numeral, sits behind the card */}
                <span
                  aria-hidden
                  className={cn(
                    "pointer-events-none absolute bottom-1 left-0 select-none font-black leading-[0.75] tracking-[-0.08em]",
                    "bg-gradient-to-t from-brand via-brand/60 to-brand/5 bg-clip-text text-transparent",
                    "text-[9rem] transition duration-300 group-hover:-translate-y-1 group-hover:scale-105 group-hover:origin-bottom-left",
                    rank === 10 && "text-[8rem]",
                  )}
                >
                  {rank}
                </span>

                <span className="sr-only">Rank {rank}</span>

                {/* Card sits above the numeral */}
                <div className="relative z-10">
                  <TalentCard talent={talent} />
                </div>
              </li>
            );
          })}
        </ol>

        <div className="mt-3 flex items-center justify-between gap-4">
          <p className="text-xs text-muted/80">Original demo profiles. Real magic starts with our first creators.</p>
          <div className="hidden shrink-0 gap-2 sm:flex">
            <button
              type="button"
              onClick={() => scroll(-1)}
              aria-label="Scroll to previous stars"
              className={cn(
                "grid size-9 place-items-center rounded-full border border-border bg-surface text-muted transition hover:border-brand/60 hover:text-fg",
                focusRing,
              )}
            >
              <ChevronLeft className="size-4" aria-hidden />
            </button>
            <button
              type="button"
              onClick={() => scroll(1)}
              aria-label="Scroll to next stars"
              className={cn(
                "grid size-9 place-items-center rounded-full border border-border bg-surface text-muted transition hover:border-brand/60 hover:text-fg",
                focusRing,
              )}
            >
              <ChevronRight className="size-4" aria-hidden />
            </button>
          </div>
        </div>
      </Container>
    </section>
  );
}