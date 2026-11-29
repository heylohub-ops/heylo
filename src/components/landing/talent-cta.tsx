import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Container } from "@/components/shared/container";
import { siteConfig } from "@/config/site";

export function TalentCta() {
  return (
    <section aria-labelledby="talent-cta-title" className="border-t border-border bg-brand-soft/40 py-14 sm:py-20">
      <Container>
        <div className="flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-brand">For creators</p>
            <h2
              id="talent-cta-title"
              className="mt-3 text-3xl font-extrabold tracking-tight text-fg sm:text-5xl"
            >
              You bring the star power.
              <br />
              We bring you closer.
            </h2>
            <p className="mt-4 text-sm text-muted sm:text-base">
              A few minutes of your time can become someone&apos;s favorite memory.
            </p>
          </div>
          <Link
            href="/join"
            className="inline-flex shrink-0 items-center gap-2 self-start rounded-md bg-brand px-5 py-3 text-sm font-bold text-white transition hover:bg-brand-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-bg dark:text-slate-950 md:self-auto"
          >
            Become a HEYLO star
            <ArrowUpRight className="size-4" aria-hidden />
          </Link>
        </div>

        <div className="mt-12 flex flex-col gap-6 border-t border-border pt-8 md:flex-row md:items-start md:justify-between">
          <p className="text-sm font-bold text-fg">Made for global audience</p>
          <div className="flex flex-wrap gap-x-8 gap-y-3">
            <ul aria-label="Supported payment methods" className="flex flex-wrap gap-x-6 gap-y-2">
              {siteConfig.paymentMethods.map((m) => (
                <li key={m} className="text-sm text-muted">
                  {m}
                </li>
              ))}
            </ul>
            <div className="border-l border-dashed border-border pl-5">
              <p className="inline-flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-muted/70">
                <span aria-hidden>•••</span>
                Local payments coming soon
              </p>
              <ul aria-label="Upcoming local payment methods" className="mt-1 flex flex-wrap gap-x-4 gap-y-1">
                {siteConfig.upcomingPaymentMethods.map((m) => (
                  <li key={m} className="text-xs italic text-muted/60">
                    {m}
                    <span className="sr-only"> (coming soon)</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
