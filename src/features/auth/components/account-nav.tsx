import { Suspense } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { focusRing } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { getCurrentUser, type CurrentUser } from "../queries";
import { SignOutButton } from "./sign-out-button";
import { Avatar, UserMenu, type MenuLink, type MenuUser } from "./user-menu";

type Variant = "desktop" | "mobile";

/**
 * Navbar account area. The guest links are the fallback, so the page's static shell
 * stays static and only this corner waits for the session.
 */
export function AccountNav({ variant }: { variant: Variant }) {
  return (
    <Suspense fallback={<GuestLinks variant={variant} />}>
      <AccountNavContent variant={variant} />
    </Suspense>
  );
}

async function AccountNavContent({ variant }: { variant: Variant }) {
  const user = await getCurrentUser();
  if (!user) return <GuestLinks variant={variant} />;

  const menuUser: MenuUser = {
    name: user.fullName ?? user.email ?? "My account",
    email: user.email,
    avatarUrl: user.avatarUrl,
  };
  const links = accountLinks(user);

  if (variant === "desktop") return <UserMenu user={menuUser} links={links} />;

  return (
    <div className="mt-4 border-t border-border pt-4">
      <div className="flex items-center gap-3 px-2 pb-2">
        <Avatar user={menuUser} />
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-fg">{menuUser.name}</p>
          {menuUser.email && <p className="truncate text-xs text-muted">{menuUser.email}</p>}
        </div>
      </div>
      <ul className="flex flex-col">
        {links.map((link) => (
          <li key={link.href}>
            <Link
              href={link.href}
              className={cn(
                "block rounded-md px-2 py-3 text-base text-fg/90 transition hover:bg-surface-2 hover:text-brand",
                focusRing,
              )}
            >
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
      <SignOutButton
        className={cn(
          "flex w-full items-center gap-2 rounded-md px-2 py-3 text-left text-base text-fg/90 transition hover:bg-surface-2 hover:text-brand disabled:opacity-60",
          focusRing,
        )}
      />
    </div>
  );
}

function accountLinks(user: CurrentUser): MenuLink[] {
  const links: MenuLink[] = [{ href: "/account", label: "My account" }];
  if (user.role === "talent") links.push({ href: "/studio", label: "Studio" });
  if (user.role === "admin") links.push({ href: "/admin", label: "Admin" });
  links.push(
    { href: "/account/orders", label: "Orders" },
    { href: "/account/deliveries", label: "Deliveries" },
    { href: "/account/wallet", label: "Wallet" },
    { href: "/account/favourites", label: "Favourites" },
  );
  if (user.role === "customer") links.push({ href: "/join/apply", label: "Become a star" });
  links.push({ href: "/account/profile", label: "Profile" });
  return links;
}

function GuestLinks({ variant }: { variant: Variant }) {
  if (variant === "desktop") {
    return (
      <>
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
      </>
    );
  }

  return (
    <div className="mt-4 grid grid-cols-2 gap-3 border-t border-border pt-4">
      <Link
        href="/login"
        className={cn(
          "rounded-md border border-border px-4 py-2.5 text-center text-sm font-medium text-fg transition hover:border-brand hover:text-brand",
          focusRing,
        )}
      >
        Log in
      </Link>
      <Link
        href="/join"
        className={cn(
          "inline-flex items-center justify-center gap-1 rounded-md bg-brand px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-strong dark:text-slate-950",
          focusRing,
        )}
      >
        Join as a star <ArrowUpRight className="size-4" aria-hidden />
      </Link>
    </div>
  );
}
