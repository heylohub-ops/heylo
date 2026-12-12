"use client";

import { useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Heart } from "lucide-react";
import { focusRing } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useFavorites } from "./favorites-provider";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Demo catalogue creators have ids like "t4" and no database row, so they can't be saved. */
export function isSavableTalent(talentId: string) {
  return UUID.test(talentId);
}

/**
 * Heart toggle for a creator. Guests are sent to log in and come back to the same page.
 * `variant="overlay"` sits on a photo; `variant="pill"` is a labelled button for profile pages.
 */
export function FavoriteButton({
  talentId,
  talentName,
  variant = "overlay",
  className,
}: {
  talentId: string;
  talentName: string;
  variant?: "overlay" | "pill";
  className?: string;
}) {
  const favorites = useFavorites();
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState("");

  if (!favorites || !isSavableTalent(talentId)) return null;
  const saved = favorites.isSaved(talentId);

  function onClick(event: React.MouseEvent) {
    event.preventDefault();
    event.stopPropagation();
    if (!favorites) return;
    if (favorites.signedIn === false) {
      router.push(`/login?next=${encodeURIComponent(pathname)}`);
      return;
    }
    const next = !saved;
    startTransition(async () => {
      const res = await favorites.setSaved(talentId, next);
      if (res.ok) setMessage(next ? `${talentName} saved to your favourites.` : `${talentName} removed from your favourites.`);
      else if (res.signedOut) router.push(`/login?next=${encodeURIComponent(pathname)}`);
      else setMessage(res.error);
    });
  }

  const label = saved ? `Remove ${talentName} from favourites` : `Save ${talentName} to favourites`;

  return (
    <>
      <button
        type="button"
        onClick={onClick}
        disabled={pending || favorites.signedIn === null}
        aria-pressed={saved}
        aria-label={variant === "overlay" ? label : undefined}
        title={label}
        className={cn(
          variant === "overlay"
            ? "grid size-8 place-items-center rounded-full bg-black/50 text-white backdrop-blur transition hover:scale-110 hover:bg-black/70"
            : "inline-flex h-10 items-center gap-2 rounded-md border border-border bg-surface px-4 text-sm font-semibold text-fg transition hover:border-rose-400 hover:text-rose-600",
          saved && variant === "overlay" && "bg-white/90 text-rose-600 hover:bg-white",
          saved && variant === "pill" && "border-rose-400/60 text-rose-600",
          "disabled:cursor-default",
          focusRing,
          className,
        )}
      >
        <Heart className={cn("size-4 transition", saved && "fill-current")} aria-hidden />
        {variant === "pill" && (saved ? "Saved" : "Save")}
      </button>
      <span aria-live="polite" className="sr-only">
        {message}
      </span>
    </>
  );
}
