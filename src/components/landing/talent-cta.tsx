import Link from "next/link";
import { ArrowUpRight, Check } from "lucide-react";
import { Container } from "@/components/shared/container";
import { siteConfig } from "@/config/site";
import { Reveal } from "./reveal";

export function TalentCta() {
  return (
    <section aria-labelledby="talent-cta-title" className="relative py-16 sm:py-24">
      <div
        aria-hidden
        className="pointer-events-none absolute right-0 top-10 h-72 w-1/2 rounded-full bg-accent/10 blur-3xl"
      />
      <Container className="relative">
        <Reveal className="flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-brand-soft">
              ✦ Your fans are waiting
            </p>
            <h2
              id="talent-cta-title"
              className="text-3xl font-bold tracking-tight text-fg sm:text-4xl lg:text-5xl"
            >
              You bring the star power.
              <br />
              <span className="text-gradient">We bring you closer.</span>
            </h2>
            <p className="mt-4 text-sm text-muted sm:text-base">
              Turn a few minutes into someone&apos;s favorite memory.
            </p>
          </div>
          <Link
            href="/join"
            className="inline-flex shrink-0 items-center gap-2 self-start rounded-full bg-brand-strong px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-brand/30 transition hover:bg-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-soft focus-visible:ring-offset-2 focus-visible:ring-offset-bg lg:self-center"
          >
            Become a HEYLO star
            <ArrowUpRight className="size-4" aria-hidden />
          </Link>
        </Reveal>

        <div className="mt-14 flex flex-col gap-5 border-t border-border pt-8 md:flex-row md:items-center md:justify-between">
          <p className="inline-flex items-center gap-2 text-sm font-medium text-fg">
            <Check className="size-4 text-emerald-400" aria-hidden />
            Made for Pakistan
          </p>
          <ul
            aria-label="Supported payment methods"
            className="flex flex-wrap items-center gap-x-8 gap-y-3"
          >
            {siteConfig.paymentMethods.map((m) => (
              <li key={m} className="text-base font-bold tracking-tight text-muted">
                {m}
              </li>
            ))}
          </ul>
          <p className="text-xs text-muted">Local payments coming soon</p>
        </div>
      </Container>
    </section>
  );
}
