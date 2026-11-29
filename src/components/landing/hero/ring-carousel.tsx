"use client";

import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, useReducedMotion, useSpring } from "motion/react";
import { ArrowUpRight, ChevronLeft, ChevronRight } from "lucide-react";
import type { Talent } from "@/data/mock";
import { cn, formatPKR } from "@/lib/utils";

const AUTO_ROTATE_MS = 3500;
const SWIPE_THRESHOLD = 40;

const focusRing =
  "outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-bg";

/** Shortest signed distance between two indices on a ring of `n` items. */
function ringDelta(from: number, to: number, n: number) {
  let d = (to - from) % n;
  if (d > n / 2) d -= n;
  if (d < -n / 2) d += n;
  return d;
}

export function RingCarousel({ talents }: { talents: Talent[] }) {
  const count = talents.length;
  const step = 360 / count;
  const reduceMotion = useReducedMotion();

  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const active = ((index % count) + count) % count;
  const current = talents[active];

  const rotation = useSpring(0, { stiffness: 70, damping: 17, mass: 1 });
  const dragged = useRef(false);

  useEffect(() => {
    const target = -index * step;
    if (reduceMotion) rotation.jump(target);
    else rotation.set(target);
  }, [index, step, reduceMotion, rotation]);

  const next = useCallback(() => setIndex((i) => i + 1), []);
  const prev = useCallback(() => setIndex((i) => i - 1), []);
  const goTo = (i: number) => setIndex((cur) => cur + ringDelta(((cur % count) + count) % count, i, count));

  useEffect(() => {
    if (paused || reduceMotion) return;
    const id = window.setInterval(() => {
      if (document.visibilityState === "visible") next();
    }, AUTO_ROTATE_MS);
    return () => window.clearInterval(id);
  }, [paused, reduceMotion, next]);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      next();
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      prev();
    }
  };

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label="Featured stars"
      tabIndex={0}
      onKeyDown={onKeyDown}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setPaused(false);
      }}
      className={cn(
        "relative mx-auto w-full max-w-[560px] select-none",
        "[--cw:96px] [--h:210px] [--r:150px]",
        "sm:[--cw:124px] sm:[--h:270px] sm:[--r:220px]",
        "lg:[--cw:148px] lg:[--h:320px] lg:[--r:270px]",
        focusRing,
      )}
    >
      <div className="relative z-10 h-[var(--h)] overflow-hidden" style={{ perspective: "1000px" }}>
        <motion.div
          className="absolute inset-0 cursor-grab active:cursor-grabbing"
          style={{ touchAction: "pan-y" }}
          onPanStart={() => {
            dragged.current = true;
          }}
          onPanEnd={(_, info) => {
            if (info.offset.x < -SWIPE_THRESHOLD) next();
            else if (info.offset.x > SWIPE_THRESHOLD) prev();
            window.setTimeout(() => {
              dragged.current = false;
            }, 0);
          }}
        >
          <motion.div
            aria-hidden
            className="absolute left-1/2 top-[52%] size-0"
            style={{ rotateY: rotation, transformStyle: "preserve-3d" }}
          >
            {talents.map((talent, i) => {
              const distance = Math.abs(ringDelta(active, i, count));
              const isFront = distance === 0;
              return (
                <div
                  key={talent.id}
                  onClick={() => {
                    if (!dragged.current && !isFront) goTo(i);
                  }}
                  className={cn(
                    "absolute left-0 top-0 ml-[calc(var(--cw)/-2)] mt-[calc(var(--cw)*-0.625)] w-[var(--cw)] transition-opacity duration-500 motion-reduce:transition-none [backface-visibility:hidden]",
                    distance === 0 && "opacity-100",
                    distance === 1 && "opacity-80",
                    distance === 2 && "opacity-45",
                    distance > 2 && "pointer-events-none opacity-0",
                  )}
                  style={{ transform: `rotateY(${i * step}deg) translateZ(var(--r))` }}
                >
                  <div
                    className={cn(
                      "relative aspect-[4/5] overflow-hidden rounded-lg bg-surface-2 transition duration-500 motion-reduce:transition-none",
                      isFront
                        ? "z-10 scale-[1.08] border-2 border-brand shadow-md"
                        : "scale-95 border border-border/70",
                    )}
                  >
                    <Image
                      src={talent.avatarUrl}
                      alt=""
                      fill
                      draggable={false}
                      priority={i === 0}
                      loading={i === 0 ? "eager" : undefined}
                      sizes="(max-width: 640px) 120px, 180px"
                      className="pointer-events-none object-cover"
                    />
                    <div
                      className={cn(
                        "absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-transparent transition-opacity duration-500",
                        !isFront && "opacity-60",
                      )}
                    />
                  </div>
                </div>
              );
            })}
          </motion.div>
        </motion.div>
      </div>

      <div className="mt-4 flex items-center gap-2 rounded-lg bg-surface-2/70 px-2 py-2">
        <button
          type="button"
          onClick={prev}
          aria-label="Previous star"
          className={cn(
            "grid size-9 shrink-0 place-items-center rounded-md text-muted transition hover:bg-surface hover:text-brand",
            focusRing,
          )}
        >
          <ChevronLeft className="size-4" aria-hidden />
        </button>
        <div className="min-w-0 flex-1 text-center" aria-live="polite" aria-atomic="true">
          <p className="text-[9px] font-semibold uppercase tracking-[0.2em] text-brand">Demo creator</p>
          <p className="truncate text-sm font-semibold text-fg">{current.name}</p>
          <p className="truncate text-[10px] text-muted">
            {current.categoryLabel} · {formatPKR(current.price)}
          </p>
        </div>
        <button
          type="button"
          onClick={next}
          aria-label="Next star"
          className={cn(
            "grid size-9 shrink-0 place-items-center rounded-md text-muted transition hover:bg-surface hover:text-brand",
            focusRing,
          )}
        >
          <ChevronRight className="size-4" aria-hidden />
        </button>
        <Link
          href={`/t/${current.slug}`}
          aria-label={`View ${current.name}'s profile`}
          className={cn(
            "grid size-9 shrink-0 place-items-center rounded-md bg-brand text-white transition hover:bg-brand-strong dark:text-slate-950",
            focusRing,
          )}
        >
          <ArrowUpRight className="size-4" aria-hidden />
        </Link>
      </div>
    </div>
  );
}
