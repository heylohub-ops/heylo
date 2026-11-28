"use client";

import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, useReducedMotion, useSpring } from "motion/react";
import { ArrowUpRight, ChevronLeft, ChevronRight } from "lucide-react";
import type { Talent } from "@/data/mock";
import { cn, formatPKR } from "@/lib/utils";
import { StageRing } from "./stage-ring";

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

  // `index` is unbounded so the ring always spins the short way round.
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

  // Auto-rotate unless paused, reduced motion, or the tab is hidden.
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
        "relative mx-auto w-full max-w-[640px] rounded-3xl select-none",
        // Ring geometry: radius, card width, 3D viewport height.
        "[--cw:104px] [--h:230px] [--r:170px]",
        "sm:[--cw:140px] sm:[--h:300px] sm:[--r:250px]",
        "lg:[--cw:168px] lg:[--h:360px] lg:[--r:310px]",
        focusRing,
      )}
    >
      {/* 3D viewport. Overflow is clipped here (not on the preserve-3d element). */}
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
            className="absolute left-1/2 top-[55%] size-0"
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
                      "relative aspect-[4/5] overflow-hidden rounded-xl bg-surface-2 transition duration-500 motion-reduce:transition-none",
                      isFront
                        ? "scale-[1.12] border-2 border-brand shadow-[0_0_40px_-4px_rgba(139,92,246,0.7)]"
                        : "scale-95 border border-white/10",
                    )}
                  >
                    <Image
                      src={talent.avatarUrl}
                      alt=""
                      fill
                      draggable={false}
                      preload={i === 0}
                      loading={i === 0 ? undefined : "eager"}
                      sizes="(max-width: 640px) 140px, 220px"
                      className="pointer-events-none object-cover"
                    />
                    <div
                      className={cn(
                        "absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent transition-colors duration-500",
                        !isFront && "bg-black/35",
                      )}
                    />
                  </div>
                </div>
              );
            })}
          </motion.div>
        </motion.div>
      </div>

      {/* Glowing stage with perspective grid; the control pill sits inside the ellipse. */}
      <div className="relative -mt-10 h-36 sm:-mt-14 sm:h-44">
        <StageRing className="pointer-events-none absolute inset-x-0 top-0 h-full w-full" />
        <div className="absolute inset-x-0 top-[39%] z-20 -translate-y-1/2 flex justify-center px-2">
          <div className="flex w-full max-w-[300px] items-center gap-1 rounded-2xl border border-white/10 bg-surface/80 p-1.5 shadow-[0_10px_40px_-10px_rgba(0,0,0,0.8)] backdrop-blur-md">
            <button
              type="button"
              onClick={prev}
              aria-label="Previous star"
              className={cn(
                "grid size-9 shrink-0 place-items-center rounded-xl text-muted transition hover:bg-white/5 hover:text-fg",
                focusRing,
              )}
            >
              <ChevronLeft className="size-4" aria-hidden />
            </button>
            <div className="min-w-0 flex-1 text-center" aria-live="polite" aria-atomic="true">
              <p className="text-[9px] font-semibold uppercase tracking-[0.2em] text-brand-soft/80">Demo creator</p>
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
                "grid size-9 shrink-0 place-items-center rounded-xl text-muted transition hover:bg-white/5 hover:text-fg",
                focusRing,
              )}
            >
              <ChevronRight className="size-4" aria-hidden />
            </button>
            <Link
              href={`/t/${current.slug}`}
              aria-label={`View ${current.name}'s profile`}
              className={cn(
                "grid size-9 shrink-0 place-items-center rounded-xl bg-brand text-white shadow-[0_0_20px_-4px_rgba(139,92,246,0.9)] transition hover:bg-brand-strong",
                focusRing,
              )}
            >
              <ArrowUpRight className="size-4" aria-hidden />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
