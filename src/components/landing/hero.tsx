import { Container } from "@/components/shared/container";
import { SearchForm } from "@/components/shared/search-form";
import { talents } from "@/data/mock";
import { RingCarousel } from "./hero/ring-carousel";

export function Hero() {
  return (
    <section aria-labelledby="hero-title" className="border-b border-border bg-surface-2/40">
      <Container className="grid items-center gap-12 py-14 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16 lg:py-20">
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-brand">Heylo! Make it personal.</p>
          <h1
            id="hero-title"
            className="mt-4 text-[2.5rem] font-extrabold leading-[1.05] tracking-tight text-fg sm:text-5xl lg:text-[3.5rem]"
          >
            Your favorite stars.
            <br />
            <span className="text-brand">Your personal moments.</span>
          </h1>
          <p className="mt-6 max-w-lg text-base leading-relaxed text-muted">
            A real video from someone they admire, made just for them. Birthdays, celebrations, pep talks —
            the kind of message they keep forever.
          </p>
          <SearchForm id="hero-search" className="mt-8 max-w-lg" />
          <p className="mt-3 text-xs text-muted">A personal connection. An unforgettable gift.</p>
        </div>

        <div className="min-w-0">
          <RingCarousel talents={talents} />
        </div>
      </Container>
    </section>
  );
}
