import Image from "next/image";
import Link from "next/link";
import { Zap } from "lucide-react";
import { Container } from "@/components/shared/container";
import { talents } from "@/data/mock";
import { Reveal } from "./reveal";

export function UrgentBanner() {
  const instant = talents.filter((t) => t.urgentAvailable).slice(0, 4);

  return (
    <section aria-labelledby="urgent-title" className="py-16 sm:py-24">
      <Container>
        <Reveal>
          {/* Gradient border: 1px of padding over a purple to fuchsia background */}
          <div className="relative rounded-3xl bg-gradient-to-r from-brand-strong via-accent to-fuchsia-500 p-px shadow-[0_0_60px_-15px_rgba(168,85,247,0.55)]">
            <div className="relative overflow-hidden rounded-[calc(1.5rem-1px)] bg-surface px-6 py-8 sm:px-10 sm:py-10">
              <div
                aria-hidden
                className="pointer-events-none absolute -left-24 -top-24 size-72 rounded-full bg-brand/20 blur-3xl"
              />
              <div className="relative flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
                  <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-brand to-fuchsia-500 text-white shadow-lg shadow-brand/30">
                    <Zap className="size-7 fill-current" aria-hidden />
                  </span>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-soft">
                      HEYLO Instant
                    </p>
                    <h2
                      id="urgent-title"
                      className="mt-2 text-2xl font-bold tracking-tight text-fg sm:text-3xl"
                    >
                      Need a video urgently?
                    </h2>
                    <p className="mt-2 max-w-md text-sm text-muted sm:text-base">
                      Some stars deliver in 1–60 minutes. Perfect for last-minute birthdays and
                      surprises.
                    </p>
                  </div>
                </div>

                <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center lg:flex-col lg:items-end xl:flex-row xl:items-center">
                  <div className="flex items-center gap-3">
                    <div className="flex -space-x-3">
                      {instant.map((t) => (
                        <Image
                          key={t.id}
                          src={t.avatarUrl}
                          alt={t.name}
                          width={40}
                          height={40}
                          className="size-10 rounded-full border-2 border-surface object-cover"
                        />
                      ))}
                    </div>
                    <span className="inline-flex items-center gap-2 text-sm font-medium text-fg">
                      <span className="relative flex size-2.5" aria-hidden>
                        <span className="absolute inline-flex size-full rounded-full bg-emerald-400 opacity-75 motion-safe:animate-ping" />
                        <span className="relative inline-flex size-2.5 rounded-full bg-emerald-400" />
                      </span>
                      Live now
                    </span>
                  </div>
                  <Link
                    href="/browse?instant=1"
                    className="inline-flex items-center gap-2 rounded-full bg-brand-strong px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-brand/30 transition hover:bg-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-soft focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
                  >
                    Shop instant <span aria-hidden>⚡</span>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </Reveal>
      </Container>
    </section>
  );
}
