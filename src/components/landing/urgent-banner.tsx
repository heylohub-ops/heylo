import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Container } from "@/components/shared/container";
import { Reveal } from "./reveal";

export function UrgentBanner() {
  return (
    <section aria-labelledby="urgent-title" className="py-10 sm:py-14">
      <Container>
        <Reveal>
          <div className="flex flex-col gap-5 rounded-lg border border-brand/20 bg-brand px-6 py-6 text-white shadow-sm dark:text-slate-950 sm:flex-row sm:items-center sm:justify-between sm:px-8">
            <div className="flex items-start gap-4">
              <span className="mt-1.5 size-2 shrink-0 rounded-full bg-accent" aria-hidden />
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-white/70 dark:text-slate-800/70">
                  Heylo instant
                </p>
                <h2 id="urgent-title" className="mt-1 text-xl font-bold tracking-tight sm:text-2xl">
                  Need it today?
                </h2>
                <p className="mt-1 max-w-xl text-sm text-white/80 dark:text-slate-800/80">
                  Some stars deliver in 1–60 minutes. Perfect for last-minute surprises.
                </p>
              </div>
            </div>
            <Link
              href="/browse?instant=1"
              className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-md bg-accent px-4 py-2.5 text-sm font-bold text-fg transition hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-brand dark:text-slate-950 dark:focus-visible:ring-slate-950 sm:self-auto"
            >
              Shop instant
              <ArrowUpRight className="size-4" aria-hidden />
            </Link>
          </div>
        </Reveal>
      </Container>
    </section>
  );
}
