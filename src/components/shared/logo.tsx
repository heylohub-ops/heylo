import Link from "next/link";
import { cn } from "@/lib/utils";

export function Logo({ className }: { className?: string }) {
  return (
    <Link
      href="/"
      aria-label="HEYLO home"
      className={cn(
        "inline-flex items-baseline text-xl font-extrabold leading-none tracking-[-0.04em] text-fg",
        className,
      )}
    >
      heylo<span className="text-brand">.</span>
    </Link>
  );
}
