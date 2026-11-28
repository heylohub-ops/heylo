import Link from "next/link";
import { ArrowRight, Gift, Play, Search, ShieldCheck, type LucideIcon } from "lucide-react";
import { Container } from "@/components/shared/container";
import { SectionHeading } from "@/components/shared/section-heading";
import { howItWorks } from "@/data/mock";
import { Reveal } from "./reveal";

const icons: LucideIcon[] = [Search, Gift, ShieldCheck, Play];

export function HowItWorks() {
  return (
    <section id="how-it-works" className="relative scroll-mt-20 py-16 sm:py-24">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-1/3 mx-auto h-64 max-w-3xl rounded-full bg-brand/10 blur-3xl"
      />
      <Container className="relative">
        <SectionHeading
          align="center"
          eyebrow="Simple request. Extraordinary reaction."
          title="Four steps. One unforgettable feeling."
        />

        <ol className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4 lg:gap-8">
          {howItWorks.map((item, i) => {
            const Icon = icons[i] ?? Search;
            return (
              <li key={item.step}>
                <Reveal delay={i * 0.08} className="flex flex-col items-center text-center">
                  <div className="flex items-center gap-4">
                    <span className="grid size-12 place-items-center rounded-2xl border border-brand/30 bg-brand/15 text-brand-soft">
                      <Icon className="size-5" aria-hidden />
                    </span>
                    <span aria-hidden className="text-4xl font-black text-fg/10">
                      {item.step}
                    </span>
                  </div>
                  <h3 className="mt-5 text-lg font-semibold text-fg">
                    <span className="sr-only">Step {item.step}: </span>
                    {item.title}
                  </h3>
                  <p className="mt-2 max-w-xs text-sm leading-relaxed text-muted">{item.body}</p>
                </Reveal>
              </li>
            );
          })}
        </ol>

        <div className="mt-12 flex justify-center">
          <Link
            href="/how-it-works"
            className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-5 py-2.5 text-sm font-medium text-fg transition hover:border-brand/50 hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-soft focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
          >
            More about the magic
            <ArrowRight className="size-4" aria-hidden />
          </Link>
        </div>
      </Container>
    </section>
  );
}
