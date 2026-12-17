"use client";

import { Suspense, useEffect, useId, useRef, useState } from "react";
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

function isNavActive(pathname: string | null, href: string) {
  return pathname !== null && (pathname === href || (href !== "/" && pathname.startsWith(`${href}/`)));
}

function DesktopNavItems({ pathname }: { pathname: string | null }) {
  return (
    <ul className="flex items-center gap-5 text-sm text-muted xl:gap-8">
      {siteConfig.nav.map((item) => {
        const active = isNavActive(pathname, item.href);
        return (
          <li key={item.label}>
            <Link
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "inline-flex items-center gap-1 rounded-md transition hover:text-brand",
                active && "font-semibold text-brand",
                focusRing,
              )}
            >
              {item.label}
              {item.label === "For business" && <ArrowUpRight className="size-3.5" aria-hidden />}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function DesktopNavWithPath() {
  return <DesktopNavItems pathname={usePathname()} />;
}

function MobileNavItems({ pathname, onNavigate }: { pathname: string | null; onNavigate: () => void }) {
  return (
    <ul className="flex flex-col">
      {siteConfig.nav.map((item) => {
        const active = isNavActive(pathname, item.href);
        return (
          <li key={item.label}>
            <Link
              href={item.href}
              aria-current={active ? "page" : undefined}
              onClick={onNavigate}
              className={cn(
                "flex items-center justify-between rounded-md px-2 py-3 text-base text-fg/90 transition hover:bg-surface-2 hover:text-brand",
                active && "font-semibold text-brand",
                focusRing,
              )}
            >
              {item.label}
              <ArrowUpRight className="size-4 text-muted" aria-hidden />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function MobileNavWithPath({ onNavigate }: { onNavigate: () => void }) {
  return <MobileNavItems pathname={usePathname()} onNavigate={onNavigate} />;
}

/**
 * `account` and `mobileAccount` are server-rendered slots (see features/auth/components/account-nav),
 * so this client component never reads the session itself.
 */
export function Navbar({ account, mobileAccount }: { account?: React.ReactNode; mobileAccount?: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const menuId = useId();
  const toggleRef = useRef<HTMLButtonElement>(null);
  const searchToggleRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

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
        {searchOpen ? (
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

            <SearchForm
              id="navbar-search"
              compact
              placeholder="Search for a star"
              buttonLabel="Submit search"
              className="hidden w-full max-w-56 xl:flex xl:max-w-xs"
            />

            <nav aria-label="Main" className="hidden lg:block">
              <Suspense fallback={<DesktopNavItems pathname={null} />}>
                <DesktopNavWithPath />
              </Suspense>
            </nav>

            <div className="flex shrink-0 items-center gap-1 sm:gap-2">
              <button
                ref={searchToggleRef}
                type="button"
                onClick={() => {
                  setOpen(false);
                  setSearchOpen(true);
                }}
                aria-label="Open search"
                className={cn(
                  "grid size-9 place-items-center rounded-md text-fg/70 transition hover:bg-surface-2 hover:text-brand xl:hidden",
                  focusRing,
                )}
              >
                <Search className="size-[18px]" aria-hidden />
              </button>

              <ThemeToggle className="size-9" />
              <Link
                href="/account/favourites"
                aria-label="Saved stars"
                className={cn(
                  "grid size-9 place-items-center rounded-md text-fg/70 transition hover:bg-surface-2 hover:text-brand",
                  focusRing,
                )}
              >
                <Heart className="size-[18px]" aria-hidden />
              </Link>
              {account}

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
            <Suspense fallback={<MobileNavItems pathname={null} onNavigate={() => setOpen(false)} />}>
              <MobileNavWithPath onNavigate={() => setOpen(false)} />
            </Suspense>
          </nav>
          {/* Close the panel when any link in the server-rendered account slot is clicked. */}
          <div
            onClick={(e) => {
              if ((e.target as HTMLElement).closest("a")) setOpen(false);
            }}
          >
            {mobileAccount}
          </div>
        </Container>
      </div>
    </header>
  );
}
