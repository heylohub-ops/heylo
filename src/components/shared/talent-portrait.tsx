import Image from "next/image";
import { cn } from "@/lib/utils";

/**
 * Creator portrait with a crisp neutral person silhouette when no photo has been uploaded yet.
 * Avoids showing random stock/placeholder faces for real creators without an avatar.
 */
export function TalentPortrait({
  src,
  alt,
  sizes,
  priority,
  preload,
  draggable,
  className,
  iconClassName,
}: {
  src?: string | null;
  alt: string;
  sizes?: string;
  priority?: boolean;
  preload?: boolean;
  draggable?: boolean;
  className?: string;
  iconClassName?: string;
}) {
  if (src) {
    return (
      <Image
        src={src}
        alt={alt}
        fill
        sizes={sizes}
        priority={priority}
        preload={preload}
        draggable={draggable}
        className={cn("object-cover", className)}
      />
    );
  }

  return (
    <div
      role={alt ? "img" : undefined}
      aria-label={alt || undefined}
      aria-hidden={alt ? undefined : true}
      className={cn(
        "relative grid size-full place-items-center overflow-hidden bg-gradient-to-b from-slate-200 via-slate-100 to-slate-300 text-slate-400 dark:from-slate-800 dark:via-slate-900 dark:to-slate-950 dark:text-slate-600",
        className,
      )}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-[radial-gradient(circle_at_50%_20%,rgba(59,130,246,0.12),transparent_70%)]"
      />
      <svg
        viewBox="0 0 120 140"
        fill="currentColor"
        aria-hidden
        className={cn("relative h-[68%] w-[68%] translate-y-[8%]", iconClassName)}
      >
        <circle cx="60" cy="44" r="24" />
        <path d="M16 134c0-25.4 19.7-44 44-44s44 18.6 44 44Z" />
      </svg>
    </div>
  );
}
