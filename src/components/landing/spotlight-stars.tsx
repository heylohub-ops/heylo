"use client";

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

export function SpotlightStars() {
  const trackRef = useRef<HTMLOListElement>(null);

  const scroll = (dir: 1 | -1) => {
    const track = trackRef.current;
    if (!track) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    track.scrollBy({ left: dir * track.clientWidth * 0.8, behavior: reduce ? "auto" : "smooth" });
  };

  return (
    <section id="spotlight" aria-labelledby="spotlight-title" className="scroll-mt-20 py-14 sm:py-20">
      <Container>
        <SectionHeading
          title={<span id="spotlight-title">Spotlight Stars</span>}
          subtitle="The people behind the messages. Pick someone who will make it mean something."
          action={
            <Link
              href="/browse"
              className={cn(
                "inline-flex shrink-0 items-center gap-1.5 self-start text-sm font-semibold text-brand transition hover:text-brand-strong sm:self-auto",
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
          className="no-scrollbar -mx-4 flex snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto px-4 pb-2 sm:-mx-6 sm:scroll-px-6 sm:px-6 lg:mx-0 lg:scroll-px-0 lg:px-0"
        >
          {topTen.slice(0, 10).map((talent, i) => (
            <li key={talent.id} className="w-[70vw] max-w-[240px] shrink-0 snap-start sm:w-[210px]">
              <TalentCard talent={talent} rank={i + 1} />
            </li>
          ))}
        </ol>

        <div className="mt-5 flex items-center justify-between gap-4">
          <p className="text-xs text-muted">Demo profiles shown until the first creator lineup goes live.</p>
          <div className="hidden shrink-0 gap-2 sm:flex">
            <button
              type="button"
              onClick={() => scroll(-1)}
              aria-label="Scroll to previous stars"
              className={cn(
                "grid size-9 place-items-center rounded-full border border-border bg-surface text-muted transition hover:border-brand hover:text-brand",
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
                "grid size-9 place-items-center rounded-full border border-border bg-surface text-muted transition hover:border-brand hover:text-brand",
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
