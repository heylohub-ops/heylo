"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, Heart, Menu, Search, X } from "lucide-react";
import { Container } from "@/components/shared/container";
import { Logo } from "@/components/shared/logo";
import { SearchForm } from "@/components/shared/search-form";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils";

const focusRing =
  "outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-bg";

export function Navbar() {
  const [open, setOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [pastHeroSearch, setPastHeroSearch] = useState(false);
  const pathname = usePathname();
  const showSearch = pathname === "/" && pastHeroSearch;
  const menuId = useId();
  const toggleRef = useRef<HTMLButtonElement>(null);
  const searchToggleRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const heroSearch = document.getElementById("hero-search");
    if (!heroSearch) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        const past = !entry.isIntersecting && entry.boundingClientRect.bottom <= 0;
        setPastHeroSearch(past);
        if (!past) setSearchOpen(false);
      },
      { threshold: 0 },
    );
    observer.observe(heroSearch);
    return () => observer.disconnect();
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    panelRef.current?.querySelector<HTMLElement>("a")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        toggleRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  useEffect(() => {
    if (!searchOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSearchOpen(false);
        window.setTimeout(() => searchToggleRef.current?.focus(), 0);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [searchOpen]);

  const closeSearch = () => {
    setSearchOpen(false);
    window.setTimeout(() => searchToggleRef.current?.focus(), 0);
  };

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-bg">
      <Container className="flex h-16 items-center justify-between gap-2 sm:gap-4">
        {showSearch && searchOpen ? (
          <>
            <SearchForm
              id="navbar-search-inline"
              compact
              placeholder="Search for a star"
              autoFocus
              className="min-w-0 flex-1"
            />
            <button
              type="button"
              onClick={closeSearch}
              aria-label="Close search"
              className={cn(
                "grid size-9 shrink-0 place-items-center rounded-md text-fg/70 transition hover:bg-surface-2 hover:text-fg",
                focusRing,
              )}
            >
              <X className="size-5" aria-hidden />
            </button>
          </>
        ) : (
          <>
            <Logo className={cn("shrink-0", focusRing)} />

            {showSearch && (
              <SearchForm
                id="navbar-search"
                compact
                placeholder="Search for a star"
                buttonLabel="Submit search"
                className="hidden w-full max-w-56 lg:flex xl:max-w-xs"
              />
            )}

            <nav aria-label="Main" className="hidden lg:block">
              <ul className="flex items-center gap-5 text-sm text-muted xl:gap-8">
                {siteConfig.nav.map((item) => (
                  <li key={item.label}>
                    <Link
                      href={item.href}
                      className={cn("inline-flex items-center gap-1 rounded-md transition hover:text-brand", focusRing)}
                    >
                      {item.label}
                      {item.label === "For business" && <ArrowUpRight className="size-3.5" aria-hidden />}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>

            <div className="flex shrink-0 items-center gap-1 sm:gap-2">
              {showSearch && (
                <button
                  ref={searchToggleRef}
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    setSearchOpen(true);
                  }}
                  aria-label="Open search"
                  className={cn(
                    "grid size-9 place-items-center rounded-md text-fg/70 transition hover:bg-surface-2 hover:text-brand lg:hidden",
                    focusRing,
                  )}
                >
                  <Search className="size-[18px]" aria-hidden />
                </button>
              )}

              <ThemeToggle />
              <Link
                href="/saved"
                aria-label="Saved stars"
                className={cn(
                  "grid size-9 place-items-center rounded-md text-fg/70 transition hover:bg-surface-2 hover:text-brand",
                  focusRing,
                )}
              >
                <Heart className="size-[18px]" aria-hidden />
              </Link>
              <Link
                href="/login"
                className={cn("hidden rounded-md px-2 text-sm text-fg/90 transition hover:text-brand lg:inline-block", focusRing)}
              >
                Log in
              </Link>
              <Link
                href="/join"
                className={cn(
                  "hidden items-center gap-1 rounded-md bg-brand px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-strong dark:text-slate-950 lg:inline-flex",
                  focusRing,
                )}
              >
                Join as a star <ArrowUpRight className="size-4" aria-hidden />
              </Link>

              <button
                ref={toggleRef}
                type="button"
                aria-expanded={open}
                aria-controls={menuId}
                aria-label={open ? "Close menu" : "Open menu"}
                onClick={() => {
                  setSearchOpen(false);
                  setOpen((v) => !v);
                }}
                className={cn("grid size-9 place-items-center rounded-md text-fg transition hover:bg-surface-2 lg:hidden", focusRing)}
              >
                {open ? <X className="size-5" aria-hidden /> : <Menu className="size-5" aria-hidden />}
              </button>
            </div>
          </>
        )}
      </Container>

      <div id={menuId} ref={panelRef} hidden={!open} className="border-t border-border bg-bg lg:hidden">
        <Container className="py-4">
          <nav aria-label="Mobile">
            <ul className="flex flex-col">
              {siteConfig.nav.map((item) => (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    onClick={() => setOpen(false)}
                    className={cn(
                      "flex items-center justify-between rounded-md px-2 py-3 text-base text-fg/90 transition hover:bg-surface-2 hover:text-brand",
                      focusRing,
                    )}
                  >
                    {item.label}
                    <ArrowUpRight className="size-4 text-muted" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className="mt-4 grid grid-cols-2 gap-3 border-t border-border pt-4">
            <Link
              href="/login"
              onClick={() => setOpen(false)}
              className={cn(
                "rounded-md border border-border px-4 py-2.5 text-center text-sm font-medium text-fg transition hover:border-brand hover:text-brand",
                focusRing,
              )}
            >
              Log in
            </Link>
            <Link
              href="/join"
              onClick={() => setOpen(false)}
              className={cn(
                "inline-flex items-center justify-center gap-1 rounded-md bg-brand px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-strong dark:text-slate-950",
                focusRing,
              )}
            >
              Join as a star <ArrowUpRight className="size-4" aria-hidden />
            </Link>
          </div>
        </Container>
      </div>
    </header>
  );
}
