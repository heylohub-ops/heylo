import Image from "next/image";
import { ArrowRight, Search, Star } from "lucide-react";
import { Container } from "@/components/shared/container";
import { talents } from "@/data/mock";
import { RingCarousel } from "./hero/ring-carousel";

const proofAvatars = talents.slice(0, 3);
const ticker = ["Real stars", "Personal messages", "Unforgettable reactions"];

export function Hero() {
  return (
    <section aria-labelledby="hero-title" className="relative isolate overflow-hidden">
      {/* Background glow */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -top-40 right-[-10%] h-[560px] w-[760px] max-w-none rounded-full bg-[radial-gradient(closest-side,rgba(139,92,246,0.28),transparent)] blur-2xl" />
        <div className="absolute -left-40 top-20 h-[420px] w-[520px] rounded-full bg-[radial-gradient(closest-side,rgba(168,85,247,0.12),transparent)] blur-2xl" />
      </div>

      <Container className="grid items-center gap-10 pb-8 pt-10 sm:pt-14 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:gap-8 lg:pb-10 lg:pt-20">
        {/* Copy */}
        <div className="min-w-0">
          <p className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs text-fg/80">
            <span className="size-1.5 rounded-full bg-brand shadow-[0_0_8px_2px_rgba(139,92,246,0.7)]" aria-hidden />
            A little star power. A lot of heart.
          </p>

          <h1
            id="hero-title"
            className="mt-5 text-[1.75rem] font-extrabold leading-[1.08] tracking-tight text-fg min-[400px]:text-[2rem] sm:text-5xl lg:text-[2.5rem] xl:text-[3.25rem]"
          >
            <span className="block">Your favorite stars.</span>
            <span className="block">
              Your <span className="text-gradient">personal moments.</span>
            </span>
          </h1>

          <p className="mt-5 max-w-md text-sm leading-relaxed text-muted sm:text-base">
            A birthday they&apos;ll never forget. A wish that means everything. Personal video messages from the
            stars you love.
          </p>

          <form
            action="/browse"
            method="get"
            role="search"
            className="mt-7 flex max-w-md items-center gap-2 rounded-2xl border border-white/10 bg-surface/80 p-1.5 pl-3.5 shadow-[0_10px_40px_-15px_rgba(139,92,246,0.45)] backdrop-blur transition focus-within:border-brand/60"
          >
            <Search className="size-4 shrink-0 text-muted" aria-hidden />
            <label htmlFor="hero-search" className="sr-only">
              Search for a star
            </label>
            <input
              id="hero-search"
              name="q"
              type="search"
              placeholder="Who would make their day?"
              autoComplete="off"
              className="min-w-0 flex-1 bg-transparent py-2 text-sm text-fg outline-none placeholder:text-muted"
            />
            <button
              type="submit"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-brand px-3.5 py-2.5 text-sm font-semibold text-white shadow-[0_0_24px_-6px_rgba(139,92,246,0.9)] transition hover:bg-brand-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
            >
              Find a star <ArrowRight className="size-4" aria-hidden />
            </button>
          </form>

          <div className="mt-6 flex items-center gap-3">
            <div className="flex -space-x-2">
              {proofAvatars.map((t) => (
                <Image
                  key={t.id}
                  src={t.avatarUrl}
                  alt=""
                  width={28}
                  height={28}
                  sizes="28px"
                  className="size-7 rounded-full border-2 border-bg object-cover"
                />
              ))}
            </div>
            <div className="text-xs">
              <p className="flex items-center gap-2 text-fg/90">
                <span className="flex text-gold" role="img" aria-label="Rated 5 out of 5">
                  {Array.from({ length: 5 }, (_, i) => (
                    <Star key={i} className="size-3 fill-current" aria-hidden />
                  ))}
                </span>
                Made to make their day
              </p>
              <p className="mt-0.5 text-muted">A personal connection. An unforgettable gift.</p>
            </div>
          </div>
        </div>

        {/* 3D ring carousel */}
        <div className="min-w-0">
          <RingCarousel talents={talents} />
        </div>
      </Container>

      <Container>
        <ul className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 border-t border-white/5 py-5 text-[10px] font-medium uppercase tracking-[0.25em] text-muted/70">
          {ticker.map((item, i) => (
            <li key={item} className="flex items-center gap-3">
              {i > 0 && <span aria-hidden>•</span>}
              {item}
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
