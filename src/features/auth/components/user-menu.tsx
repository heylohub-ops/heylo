"use client";

import { useEffect, useId, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronDown, LogOut } from "lucide-react";
import { focusRing } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { signOut } from "../actions";

export type MenuLink = { href: string; label: string };

export type MenuUser = { name: string; email: string | null; avatarUrl: string | null };

export function Avatar({ user, className }: { user: MenuUser; className?: string }) {
  return user.avatarUrl ? (
    <Image
      src={user.avatarUrl}
      alt=""
      width={32}
      height={32}
      className={cn("size-8 rounded-full object-cover", className)}
    />
  ) : (
    <span
      aria-hidden
      className={cn("grid size-8 place-items-center rounded-full bg-brand-soft text-sm font-bold text-brand", className)}
    >
      {user.name.charAt(0).toUpperCase()}
    </span>
  );
}

/** Desktop avatar dropdown. */
export function UserMenu({ user, links }: { user: MenuUser; links: MenuLink[] }) {
  const [open, setOpen] = useState(false);
  const menuId = useId();
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative hidden lg:block">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label="Account menu"
        onClick={() => setOpen((v) => !v)}
        className={cn("flex items-center gap-1 rounded-full p-0.5 pr-1.5 transition hover:bg-surface-2", focusRing)}
      >
        <Avatar user={user} />
        <ChevronDown className="size-4 text-muted" aria-hidden />
      </button>

      <div
        id={menuId}
        hidden={!open}
        className="absolute right-0 top-full mt-2 w-60 rounded-xl border border-border bg-surface p-1.5 shadow-xl"
      >
        <div className="px-2.5 py-2">
          <p className="truncate text-sm font-semibold text-fg">{user.name}</p>
          {user.email && <p className="truncate text-xs text-muted">{user.email}</p>}
        </div>
        <div className="my-1 h-px bg-border" />
        {links.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            onClick={() => setOpen(false)}
            className={cn("block rounded-md px-2.5 py-2 text-sm text-fg/90 transition hover:bg-surface-2 hover:text-brand", focusRing)}
          >
            {link.label}
          </Link>
        ))}
        <div className="my-1 h-px bg-border" />
        <form action={signOut}>
          <button
            type="submit"
            className={cn(
              "flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-sm text-fg/90 transition hover:bg-surface-2 hover:text-brand",
              focusRing,
            )}
          >
            <LogOut className="size-4" aria-hidden /> Log out
          </button>
        </form>
      </div>
    </div>
  );
}
