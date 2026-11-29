import Link from "next/link";
import {
  ArrowUpRight,
  Cake,
  Heart,
  Laugh,
  Moon,
  Sparkles,
  Trophy,
  type LucideIcon,
} from "lucide-react";
import { Container } from "@/components/shared/container";
import { SectionHeading } from "@/components/shared/section-heading";
import { occasions, type Occasion } from "@/data/mock";
import { cn } from "@/lib/utils";
import { Reveal } from "./reveal";

const icons: Record<string, LucideIcon> = {
  birthday: Cake,
  love: Heart,
  motivation: Trophy,
  "just-because": Sparkles,
  eid: Moon,
  roast: Laugh,
};

// Full class strings so Tailwind can detect them at build time.
const tones: Record<Occasion["tone"], { card: string; icon: string }> = {
  violet: {
    card: "bg-violet-950/40 border-violet-500/20 hover:border-violet-400/50",
    icon: "text-violet-300",
  },
  rose: {
    card: "bg-rose-950/40 border-rose-500/20 hover:border-rose-400/50",
    icon: "text-rose-300",
  },
  amber: {
    card: "bg-amber-950/40 border-amber-500/20 hover:border-amber-400/50",
    icon: "text-amber-300",
  },
  emerald: {
    card: "bg-emerald-950/40 border-emerald-500/20 hover:border-emerald-400/50",
    icon: "text-emerald-300",
  },
  sky: {
    card: "bg-sky-950/40 border-sky-500/20 hover:border-sky-400/50",
    icon: "text-sky-300",
  },
  fuchsia: {
    card: "bg-fuchsia-950/40 border-fuchsia-500/20 hover:border-fuchsia-400/50",
    icon: "text-fuchsia-300",
  },
};

export function Occasions() {
  return (
    <section aria-labelledby="occasions-title" className="py-16 sm:py-24">
      <Container>
        <SectionHeading
          eyebrow="A star for every story"
          title={<span id="occasions-title">Make their moment a little bigger.</span>}
          action={<p className="text-sm text-muted">Whatever the occasion, make it personal.</p>}
        />

        <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
          {occasions.map((o, i) => {
            const Icon = icons[o.slug] ?? Sparkles;
            const tone = tones[o.tone];
            return (
              <li key={o.slug}>
                <Reveal delay={i * 0.05} className="h-full">
                  <Link
                    href={`/browse?occasion=${o.slug}`}
                    className={cn(
                      "group relative flex h-full min-h-36 flex-col rounded-2xl border p-4 transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-brand/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-soft focus-visible:ring-offset-2 focus-visible:ring-offset-bg motion-reduce:hover:translate-y-0 sm:min-h-44 sm:p-6 dark:hover:shadow-black/40",
                      tone.card,
                    )}
                  >
                    <Icon className={cn("size-6 sm:size-7", tone.icon)} aria-hidden />
                    <ArrowUpRight
                      className="absolute right-4 top-4 size-4 text-muted transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-fg sm:right-5 sm:top-5"
                      aria-hidden
                    />
                    <h3 className="mt-auto pt-6 text-sm font-semibold text-fg sm:text-lg">
                      {o.title}
                    </h3>
                    <p className="mt-1 text-xs text-muted sm:text-sm">{o.blurb}</p>
                  </Link>
                </Reveal>
              </li>
            );
          })}
        </ul>
      </Container>
    </section>
  );
}
