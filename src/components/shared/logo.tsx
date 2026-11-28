import Link from "next/link";
import { cn } from "@/lib/utils";

export function Logo({ className }: { className?: string }) {
  return (
    <Link
      href="/"
      aria-label="HEYLO home"
      className={cn("inline-flex items-start text-2xl font-extrabold tracking-tight text-fg", className)}
    >
      heylo
      <span className="ml-0.5 text-base leading-none text-brand" aria-hidden>
        ✦
      </span>
    </Link>
  );
}
