"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Heart, Menu, X } from "lucide-react";
import { Container } from "@/components/shared/container";
import { Logo } from "@/components/shared/logo";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils";

const focusRing =
  "outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-bg";

export function Navbar() {
  const [open, setOpen] = useState(false);
  const menuId = useId();
  const toggleRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  // Escape closes the menu and returns focus to the toggle.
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

  return (
    <header className="sticky top-0 z-50 border-b border-white/5 bg-bg/70 backdrop-blur-xl supports-[backdrop-filter]:bg-bg/55">
      <Container className="flex h-16 items-center justify-between gap-4">
        <Logo className={cn("rounded-md", focusRing)} />

        <nav aria-label="Main" className="hidden md:block">
          <ul className="flex items-center gap-8 text-sm text-muted">
            {siteConfig.nav.map((item) => (
              <li key={item.label}>
                <Link
                  href={item.href}
                  className={cn("inline-flex items-center gap-1 rounded-md transition hover:text-fg", focusRing)}
                >
                  {item.label}
                  {item.label === "For business" && <ArrowUpRight className="size-3.5" aria-hidden />}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-1 sm:gap-3">
          <Link
            href="/saved"
            aria-label="Saved stars"
            className={cn(
              "grid size-10 place-items-center rounded-full text-fg/80 transition hover:bg-white/5 hover:text-fg",
              focusRing,
            )}
          >
            <Heart className="size-[18px]" aria-hidden />
          </Link>
          <Link
            href="/login"
            className={cn("hidden rounded-md px-2 text-sm text-fg/90 transition hover:text-fg md:inline-block", focusRing)}
          >
            Log in
          </Link>
          <Link
            href="/join"
            className={cn(
              "hidden items-center gap-1 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm font-medium text-fg transition hover:border-brand/60 hover:bg-brand/15 md:inline-flex",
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
            onClick={() => setOpen((v) => !v)}
            className={cn(
              "grid size-10 place-items-center rounded-full text-fg transition hover:bg-white/5 md:hidden",
              focusRing,
            )}
          >
            {open ? <X className="size-5" aria-hidden /> : <Menu className="size-5" aria-hidden />}
          </button>
        </div>
      </Container>

      {/* Mobile menu panel */}
      <div
        id={menuId}
        ref={panelRef}
        hidden={!open}
        className="border-t border-white/5 bg-bg/95 backdrop-blur-xl md:hidden"
      >
        <Container className="py-4">
          <nav aria-label="Mobile">
            <ul className="flex flex-col">
              {siteConfig.nav.map((item) => (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    onClick={() => setOpen(false)}
                    className={cn(
                      "flex items-center justify-between rounded-lg px-2 py-3 text-base text-fg/90 transition hover:bg-white/5",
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
          <div className="mt-4 grid grid-cols-2 gap-3 border-t border-white/5 pt-4">
            <Link
              href="/login"
              onClick={() => setOpen(false)}
              className={cn(
                "rounded-full border border-border px-4 py-2.5 text-center text-sm font-medium text-fg transition hover:bg-white/5",
                focusRing,
              )}
            >
              Log in
            </Link>
            <Link
              href="/join"
              onClick={() => setOpen(false)}
              className={cn(
                "inline-flex items-center justify-center gap-1 rounded-full bg-brand px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-strong",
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
