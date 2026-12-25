import Image from "next/image";
import Link from "next/link";
import logo from "@/data/Favicon.png";
import { cn } from "@/lib/utils";

export function Logo({ className }: { className?: string }) {
  return (
    <Link
      href="/"
      aria-label="HEYLO home"
      className={cn("inline-flex items-center", className)}
    >
      <Image
        src={logo}
        alt=""
        className="h-8 w-auto rounded-lg ring-1 ring-black/10 dark:ring-white/15 sm:h-9"
      />
    </Link>
  );
}
