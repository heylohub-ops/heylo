import { Star } from "lucide-react";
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
          className={i < rating ? "size-3.5 fill-gold text-gold" : "size-3.5 text-border"}
        />
      ))}
    </div>
  );
}

export function Reviews() {
  return (
    <section aria-labelledby="reviews-title" className="py-14 sm:py-20">
      <Container>
        <SectionHeading
          title={<span id="reviews-title">What people say after</span>}
          subtitle="The best part is the reaction. A few notes from people who have been there."
          action={
            <p className="self-start text-sm text-muted sm:self-auto">
              <span className="text-2xl font-extrabold text-fg">4.9</span> average from{" "}
              <span className="font-semibold text-fg">99+</span> videos
            </p>
          }
        />

        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {reviews.slice(0, 3).map((r) => (
            <li
              key={r.id}
              className="flex flex-col rounded-xl border border-border bg-surface p-6 shadow-sm"
            >
              <Stars rating={r.rating} />
              <blockquote className="mt-5 flex-1 text-lg font-semibold leading-snug text-fg">
                “{r.body}”
              </blockquote>
              <div className="mt-6 border-t border-border pt-4">
                <p className="text-sm font-bold text-fg">{r.author}</p>
                <p className="mt-0.5 text-xs text-muted">
                  {r.occasion} · for {r.talentName}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
