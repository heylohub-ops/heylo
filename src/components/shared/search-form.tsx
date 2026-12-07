"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Search } from "lucide-react";
import { cn } from "@/lib/utils";

type SearchFormProps = {
  id: string;
  className?: string;
  placeholder?: string;
  buttonLabel?: string;
  compact?: boolean;
  autoFocus?: boolean;
};

export function SearchForm({
  id,
  className,
  placeholder = "Who would make their day?",
  buttonLabel = "Find a star",
  compact = false,
  autoFocus = false,
}: SearchFormProps) {
  const router = useRouter();
  const [q, setQ] = useState("");

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmed = q.trim();
    if (window.location.pathname === "/browse") {
      const sp = new URLSearchParams(window.location.search);
      if (trimmed) sp.set("q", trimmed);
      else sp.delete("q");
      const qs = sp.toString();
      window.history.replaceState(null, "", qs ? `/browse?${qs}` : "/browse");
      window.dispatchEvent(new CustomEvent("heylo:browse-query", { detail: trimmed }));
      return;
    }
    router.push(trimmed ? `/browse?q=${encodeURIComponent(trimmed)}` : "/browse");
  }

  return (
    <form
      action="/browse"
      method="get"
      role="search"
      onSubmit={handleSubmit}
      className={cn(
        "flex w-full items-center gap-2 rounded-lg border border-border bg-surface p-1.5 pl-3 shadow-sm transition focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/15",
        compact && "max-w-3xl",
        className,
      )}
    >
      <Search className="size-4 shrink-0 text-brand" aria-hidden />
      <label htmlFor={id} className="sr-only">
        Search for a star
      </label>
      <input
        id={id}
        name="q"
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder={placeholder}
        autoComplete="off"
        autoFocus={autoFocus}
        className="min-w-0 flex-1 bg-transparent py-1.5 text-sm text-fg outline-none placeholder:text-muted"
      />
      <button
        type="submit"
        aria-label={buttonLabel}
        className={cn(
          "inline-flex shrink-0 items-center justify-center gap-1.5 rounded-md bg-brand text-sm font-semibold text-white transition hover:bg-brand-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-bg dark:text-slate-950",
          compact ? "size-9 p-0" : "px-4 py-2",
        )}
      >
        {!compact && <span>{buttonLabel}</span>}
        <ArrowRight className="size-4" aria-hidden />
      </button>
    </form>
  );
}
