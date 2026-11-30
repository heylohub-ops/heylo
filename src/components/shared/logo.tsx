import Image from "next/image";
import Link from "next/link";
import logo from "@/data/Logo.png";
import { cn } from "@/lib/utils";

export function Logo({ className }: { className?: string }) {
  return (
    <Link
      href="/"
      aria-label="HEYLO home"
      className={cn("inline-flex items-center", className)}
    >
      <Image src={logo} alt="" className="h-7 w-auto sm:h-8" />
    </Link>
  );
}
