import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Container } from "@/components/shared/container";
import { siteConfig } from "@/config/site";

export function TalentCta() {
  return (
    <section aria-labelledby="talent-cta-title" className="border-t border-border bg-brand-soft/40 py-10 sm:py-14">
      <Container>
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <h2
              id="talent-cta-title"
              className="text-3xl font-extrabold tracking-tight text-fg sm:text-5xl"
            >
              You bring the star power.
              <br />
              We bring you closer.
            </h2>
            <p className="mt-3 text-sm text-muted sm:text-base">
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

        <div className="mt-8 flex flex-col gap-6 border-t border-border pt-6 md:flex-row md:items-start md:justify-between">
          <p className="text-sm font-bold text-fg">Made for global audience</p>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:gap-8">
            <ul aria-label="Supported payment methods" className="flex flex-wrap gap-2">
              {siteConfig.paymentMethods.map((m) => (
                <li
                  key={m}
                  className="rounded-full border border-border bg-surface px-2.5 py-1 text-xs text-muted"
                >
                  {m}
                </li>
              ))}
            </ul>
            <div>
              <p className="text-sm font-bold text-fg">Local payments available</p>
              <ul aria-label="Local payment methods" className="mt-2 flex flex-wrap gap-2">
                {siteConfig.localPaymentMethods.map((m) => (
                  <li
                    key={m}
                    className="rounded-full border border-brand/25 bg-brand-soft/60 px-2.5 py-1 text-xs font-medium text-fg"
                  >
                    {m}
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
