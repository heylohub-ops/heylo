import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { Container } from "@/components/shared/container";
import { buttonClass } from "@/components/ui/button";
import { getSavedTalents } from "@/data/catalogue";
import { SavedStars } from "@/features/catalogue/components/saved-stars";

export const metadata: Metadata = {
  title: "Your favourites | HEYLO",
  description: "The stars you've saved for the right moment, all in one place.",
};

export default function SavedPage() {
  const saved = getSavedTalents();

  return (
    <>
      <section className="relative overflow-hidden border-b border-border/60 bg-surface-2/40">
        <div
          aria-hidden
          className="pointer-events-none absolute -left-24 -top-20 size-72 rounded-full bg-brand/15 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -right-16 bottom-0 size-64 rounded-full bg-accent/10 blur-3xl"
        />
        <Container className="relative py-10 sm:py-14">
          <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Favourites" }]} />

          <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
            <div>
              <h1 className="max-w-2xl text-4xl font-extrabold tracking-tight text-fg sm:text-5xl">
                Favourites <span className="text-gradient">worth bookmarking.</span>
              </h1>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
                Save the stars who made you smile, then come back when the moment is right. Every favourite keeps their
                price, delivery time and instant availability up to date.
              </p>
            </div>

            <Link href="/categories" className={buttonClass("primary", "shrink-0")}>
              Browse categories
              <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
        </Container>
      </section>

      <section className="py-8 sm:py-10">
        <Container>
          <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_300px]">
            <SavedStars initial={saved} />
            <SavedAside />
          </div>
        </Container>
      </section>
    </>
  );
}

const giftingTips = [
  {
    title: "Use their real name",
    body: "It's the tiny detail that makes a video feel made for them.",
  },
  {
    title: "Name the occasion",
    body: "Birthday, anniversary, or pep talk. A little context goes a long way.",
  },
  {
    title: "Add one inside joke",
    body: "The line only your people will get. That's the replay button moment.",
  },
];

const promises = [
  { icon: ShieldCheck, text: "Secure PKR checkout" },
  { icon: Clock, text: "Clear delivery windows" },
  { icon: RefreshCw, text: "Revision support if needed" },
];

function SavedAside() {
  return (
    <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
      <div className="rounded-2xl border border-border bg-surface p-5">
        <h2 className="flex items-center gap-2 text-sm font-bold text-fg">
          <Sparkles className="size-4 text-accent" aria-hidden />
          Make it personal
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-muted">
          Three details that turn a short video into a keepsake.
        </p>
        <ul className="mt-4 space-y-3.5">
          {giftingTips.map((tip) => (
            <li key={tip.title} className="flex gap-2.5">
              <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />
              <div>
                <p className="text-xs font-semibold text-fg">{tip.title}</p>
                <p className="mt-0.5 text-xs leading-relaxed text-muted">{tip.body}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>

      <div className="relative overflow-hidden rounded-2xl bg-brand p-5 text-white shadow-sm dark:text-slate-950">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-8 -top-8 size-28 rounded-full bg-white/15 blur-2xl"
        />
        <h2 className="relative text-sm font-bold">Need a fresh idea?</h2>
        <p className="relative mt-1.5 text-xs leading-relaxed text-white/80 dark:text-slate-900/75">
          Start with the occasion, then find a star who fits the moment.
        </p>
        <Link
          href="/categories"
          className="relative mt-4 inline-flex h-9 items-center gap-1.5 rounded-md bg-white px-3 text-xs font-bold text-brand transition hover:bg-white/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-brand dark:focus-visible:ring-slate-950"
        >
          Explore categories
          <ArrowRight className="size-3.5" aria-hidden />
        </Link>
      </div>

      <div className="rounded-2xl border border-border bg-surface-2/60 p-5">
        <h2 className="text-sm font-bold text-fg">Book with confidence</h2>
        <ul className="mt-3 space-y-2.5">
          {promises.map(({ icon: Icon, text }) => (
            <li key={text} className="flex items-center gap-2 text-xs text-muted">
              <Icon className="size-4 shrink-0 text-brand" aria-hidden />
              {text}
            </li>
          ))}
        </ul>
      </div>
    </aside>
  );
}
