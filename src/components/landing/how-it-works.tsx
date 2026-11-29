import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Container } from "@/components/shared/container";
import { SectionHeading } from "@/components/shared/section-heading";
import { howItWorks } from "@/data/mock";
import { Reveal } from "./reveal";

export function HowItWorks() {
  return (
    <section id="how-it-works" className="scroll-mt-20 border-y border-border py-14 sm:py-20">
      <Container>
        <SectionHeading
          title="How HEYLO works"
          subtitle="Four small steps between you and a reaction they will not forget."
        />

        <ol className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
          {howItWorks.map((item, i) => (
            <li key={item.step}>
              <Reveal delay={i * 0.05}>
                <span className="inline-grid size-10 place-items-center rounded-lg bg-brand-soft text-sm font-extrabold text-brand">
                  {item.step}
                </span>
                <h3 className="mt-4 text-lg font-bold text-fg">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{item.body}</p>
              </Reveal>
            </li>
          ))}
        </ol>

        <div className="mt-10">
          <Link
            href="/how-it-works"
            className="inline-flex items-center gap-2 rounded-md border border-border px-4 py-2.5 text-sm font-semibold text-fg transition hover:border-brand hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
          >
            More about how it works
            <ArrowRight className="size-4" aria-hidden />
          </Link>
        </div>
      </Container>
    </section>
  );
}
