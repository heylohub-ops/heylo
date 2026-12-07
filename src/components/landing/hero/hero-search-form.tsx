"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Search } from "lucide-react";

export function HeroSearchForm() {
  const router = useRouter();
  const [q, setQ] = useState("");

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmed = q.trim();
    router.push(trimmed ? `/browse?q=${encodeURIComponent(trimmed)}` : "/browse");
  }

  return (
    <form
      action="/browse"
      method="get"
      role="search"
      onSubmit={handleSubmit}
      className="mt-6 flex max-w-md items-center gap-2 rounded-2xl border border-border bg-surface/80 p-1.5 pl-3.5 shadow-[0_10px_40px_-15px_rgba(37,99,235,0.35)] backdrop-blur transition focus-within:border-brand/60"
    >
      <Search className="size-4 shrink-0 text-muted" aria-hidden />
      <label htmlFor="hero-search" className="sr-only">
        Search for a star
      </label>
      <input
        id="hero-search"
        name="q"
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Who would make their day?"
        autoComplete="off"
        className="min-w-0 flex-1 bg-transparent py-2 text-sm text-fg outline-none placeholder:text-muted"
      />
      <button
        type="submit"
        className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-brand px-3.5 py-2.5 text-sm font-semibold text-white shadow-[0_0_24px_-6px_rgba(37,99,235,0.7)] transition hover:bg-brand-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-bg dark:text-slate-950"
      >
        Find a star <ArrowRight className="size-4" aria-hidden />
      </button>
    </form>
  );
}
