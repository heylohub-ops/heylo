import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
import { HowItWorksTrail } from "@/components/how-it-works/how-it-works-trail";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { Container } from "@/components/shared/container";
import { buttonClass } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "How HEYLO Works | HEYLO",
  description:
    "Follow the 4 simple steps to book a personalised video message from your favorite star on HEYLO — from discovery to a moment they keep forever.",
};

export default function HowItWorksPage() {
  return (
    <div className="relative overflow-x-clip">
      {/* Hero Header */}
      <section className="relative overflow-hidden border-b border-border/70 bg-surface-2/50">
        <div
          aria-hidden
          className="pointer-events-none absolute -top-32 left-1/2 h-96 w-[44rem] -translate-x-1/2 rounded-full bg-brand/15 blur-[110px]"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-24 right-[-6%] size-72 rounded-full bg-accent/15 blur-[100px]"
        />

        <Container className="relative py-10 sm:py-14 lg:py-16">
          <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "How it works" }]} />

          <div className="mx-auto mt-6 max-w-3xl text-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-border bg-surface/90 px-3.5 py-1.5 text-xs font-semibold text-muted shadow-xs backdrop-blur">
              <Sparkles className="size-3.5 text-brand" aria-hidden />
              4 steps · From discovery to forever
            </div>

            <h1 className="mt-5 text-4xl font-black tracking-tight text-fg sm:text-5xl lg:text-6xl">
              How <span className="text-gradient">HEYLO</span> works
            </h1>

            <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-muted sm:text-base">
              Follow the trail from finding their favorite star to receiving a one-of-a-kind video message made just
              for them.
            </p>
          </div>
        </Container>
      </section>

      {/* Main 4-Step Trail Section */}
      <section aria-label="Four steps to your HEYLO moment" className="studio-bg relative py-12 sm:py-16 lg:py-20">
        <Container>
          <HowItWorksTrail />

          {/* End-of-trail destination CTA */}
          <div className="mx-auto mt-10 max-w-4xl">
            <div className="relative overflow-hidden rounded-3xl border border-brand/25 bg-brand px-6 py-9 text-white shadow-lg shadow-brand/15 dark:text-slate-950 sm:px-10 sm:py-11">
              <div
                aria-hidden
                className="pointer-events-none absolute -right-12 -top-16 size-56 rounded-full bg-white/20 blur-3xl"
              />
              <div
                aria-hidden
                className="pointer-events-none absolute -bottom-20 left-1/4 size-56 rounded-full bg-accent/30 blur-3xl"
              />

              <div className="relative flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest text-white/80 dark:text-slate-900/75">
                    Ready when you are
                  </p>
                  <h2 className="mt-1.5 text-2xl font-extrabold tracking-tight sm:text-3xl">
                    Start step 01 and make their day.
                  </h2>
                  <p className="mt-2 max-w-lg text-sm leading-relaxed text-white/85 dark:text-slate-900/80">
                    Explore verified actors, singers, cricketers and creators ready to record your personal moment.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <Link
                    href="/browse"
                    className="inline-flex h-11 items-center gap-2 rounded-md bg-white px-5 text-sm font-bold text-brand shadow-sm transition hover:bg-white/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-brand dark:bg-slate-950 dark:text-white dark:hover:bg-slate-900 dark:focus-visible:ring-slate-950"
                  >
                    Browse stars
                    <ArrowRight className="size-4" aria-hidden />
                  </Link>
                  <Link
                    href="/categories"
                    className={buttonClass(
                      "outline",
                      "border-white/30 bg-transparent text-white hover:border-white hover:bg-white/10 hover:text-white dark:border-slate-950/25 dark:bg-transparent dark:text-slate-950 dark:hover:border-slate-950 dark:hover:bg-slate-950/10 dark:hover:text-slate-950",
                    )}
                  >
                    All categories
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </Container>
      </section>
    </div>
  );
}
