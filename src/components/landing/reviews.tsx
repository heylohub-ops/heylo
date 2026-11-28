import { Quote, Star } from "lucide-react";
import { Container } from "@/components/shared/container";
import { SectionHeading } from "@/components/shared/section-heading";
import { reviews } from "@/data/mock";

function Stars({ rating }: { rating: number }) {
  return (
    <div className="flex gap-0.5" role="img" aria-label={`${rating} out of 5 stars`}>
      {Array.from({ length: 5 }, (_, i) => (
        <Star
          key={i}
          aria-hidden
          className={i < rating ? "size-4 fill-gold text-gold" : "size-4 text-border"}
        />
      ))}
    </div>
  );
}

export function Reviews() {
  return (
    <section aria-labelledby="reviews-title" className="py-16 sm:py-24">
      <Container>
        <SectionHeading
          eyebrow="Recent reviews"
          title={<span id="reviews-title">Real reactions. Real moments.</span>}
          action={
            <div className="inline-flex items-center gap-3 self-start rounded-full border border-border bg-surface px-4 py-2 sm:self-auto">
              <Star className="size-5 fill-gold text-gold" aria-hidden />
              <p className="text-sm text-muted">
                <span className="font-bold text-fg">4.9</span> average from{" "}
                <span className="font-semibold text-fg">1,200+</span> videos
              </p>
            </div>
          }
        />
      </Container>

      {/* Full-bleed scroller whose first card lines up with the container edge */}
      <ul
        aria-label="Customer reviews"
        className="no-scrollbar flex snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto px-4 pb-2 sm:scroll-px-6 sm:px-6 lg:scroll-px-8 lg:px-8 xl:scroll-px-[max(2rem,calc((100vw-80rem)/2+2rem))] xl:px-[max(2rem,calc((100vw-80rem)/2+2rem))]"
      >
        {reviews.map((r) => (
          <li
            key={r.id}
            className="flex w-[85%] max-w-sm shrink-0 snap-start flex-col rounded-2xl border border-border bg-surface p-6 sm:w-80"
          >
            <div className="flex items-center justify-between">
              <Stars rating={r.rating} />
              <Quote className="size-6 text-brand/40" aria-hidden />
            </div>
            <blockquote className="mt-4 flex-1 text-[15px] leading-relaxed text-fg/90">
              “{r.body}”
            </blockquote>
            <div className="mt-6 border-t border-border pt-4">
              <p className="font-semibold text-fg">{r.author}</p>
              <p className="mt-0.5 text-xs text-muted">
                {r.occasion} · for {r.talentName}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
