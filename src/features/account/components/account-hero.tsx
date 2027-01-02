import Image from "next/image";
import Link from "next/link";
import { CalendarHeart, Search, UserRound } from "lucide-react";
import { formatDate } from "@/components/shared/dashboard-ui";
import { ShaderBackdrop } from "@/components/shared/shader-backdrop";
import { buttonClass } from "@/components/ui/button";

/** Welcome banner for the fan dashboard: avatar, greeting and the two things fans do most. */
export function AccountHero({
  name,
  avatarUrl,
  eyebrow,
  greeting,
  memberSince,
  totalOrders,
}: {
  name: string;
  avatarUrl: string | null;
  eyebrow: string;
  greeting: string;
  memberSince: string | null;
  totalOrders: number;
}) {
  const initials = name.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase() || "?";
  return (
    <section className="relative isolate mb-6 overflow-hidden rounded-3xl border border-border bg-[#0b1220] text-white shadow-lg">
      <ShaderBackdrop className="absolute inset-0 -z-20" colors={["#0b1220", "#be185d", "#7c3aed", "#2563eb", "#0b1220"]} />
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#0b1220]/90 via-[#0b1220]/55 to-transparent" />

      <div className="flex flex-col items-start gap-4 p-5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-5 sm:p-8">
        {avatarUrl ? (
          <Image src={avatarUrl} alt="" width={76} height={76} className="size-16 shrink-0 rounded-full object-cover ring-4 ring-white/25 sm:size-[76px]" />
        ) : (
          <span className="grid size-16 shrink-0 place-items-center rounded-full bg-white/15 text-xl font-semibold ring-4 ring-white/25 backdrop-blur sm:size-[76px] sm:text-2xl">
            {initials}
          </span>
        )}

        <div className="w-full min-w-0 sm:w-auto sm:flex-1">
          <p className="text-xs font-medium uppercase tracking-[0.14em] text-white/70">{eyebrow}</p>
          <h1 className="mt-1 text-2xl font-semibold leading-tight tracking-tight sm:text-[1.9rem]">{greeting}</h1>
          <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-white/80">
            {memberSince && (
              <span className="inline-flex items-center gap-1.5">
                <CalendarHeart className="size-4" aria-hidden />
                Fan since {formatDate(memberSince)}
              </span>
            )}
            <span>
              {totalOrders} order{totalOrders === 1 ? "" : "s"} placed
            </span>
          </p>
        </div>

        <div className="flex w-full flex-wrap gap-2 sm:w-auto">
          <Link href="/browse" className={buttonClass("primary", "h-9 gap-1.5 px-3 text-xs")}>
            <Search className="size-3.5" aria-hidden /> Find a creator
          </Link>
          <Link
            href="/account/profile"
            className={buttonClass("outline", "h-9 gap-1.5 border-white/30 bg-white/10 px-3 text-xs text-white hover:bg-white/20")}
          >
            <UserRound className="size-3.5" aria-hidden /> Edit profile
          </Link>
        </div>
      </div>
    </section>
  );
}
