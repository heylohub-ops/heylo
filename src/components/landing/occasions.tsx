import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Container } from "@/components/shared/container";
import { SectionHeading } from "@/components/shared/section-heading";
import { occasions } from "@/data/mock";
import { Reveal } from "./reveal";

export function Occasions() {
  return (
    <section aria-labelledby="occasions-title" className="py-14 sm:py-20">
      <Container>
        <SectionHeading
          eyebrow="Occasions"
          title={<span id="occasions-title">A star for every story</span>}
          subtitle="Whatever the moment, there is someone who can make it feel more personal."
        />

        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {occasions.map((o, i) => (
            <li key={o.slug}>
              <Reveal delay={i * 0.04} className="h-full">
                <Link
                  href={`/browse?occasion=${o.slug}`}
                  className="group flex h-full min-h-40 flex-col rounded-xl border border-border bg-surface p-6 shadow-sm transition hover:-translate-y-0.5 hover:border-brand hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
                >
                  <div className="flex items-start justify-between">
                    <span className="rounded-full bg-brand-soft px-2.5 py-1 text-xs font-bold text-brand">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <ArrowUpRight
                      className="size-4 text-muted transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-brand"
                      aria-hidden
                    />
                  </div>
                  <h3 className="mt-auto pt-8 text-xl font-bold text-fg">{o.title}</h3>
                  <p className="mt-1 text-sm text-muted">{o.blurb}</p>
                </Link>
              </Reveal>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
