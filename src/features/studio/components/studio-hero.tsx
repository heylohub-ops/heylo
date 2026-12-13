import Image from "next/image";
import Link from "next/link";
import { ExternalLink, Star } from "lucide-react";
import { ShaderBackdrop } from "@/components/shared/shader-backdrop";
import { buttonClass } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { MIN_RATING_ORDERS } from "@/features/catalogue/rating";
import type { StudioTalent } from "../queries";
import { CopyLinkButton } from "./copy-link-button";

/** Welcome banner: the creator's own cover photo under a colour wash, or drifting colour blobs if none. */
export function StudioHero({ talent, eyebrow, greeting }: { talent: StudioTalent; eyebrow: string; greeting: string }) {
  const initials = talent.displayName.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();
  return (
    <section className="relative isolate mb-6 overflow-hidden rounded-3xl border border-border bg-[#0b1220] text-white shadow-lg">
      {talent.coverUrl ? (
        <Image src={talent.coverUrl} alt="" fill priority sizes="(min-width: 1024px) 900px, 100vw" className="-z-20 object-cover opacity-60" />
      ) : (
        <ShaderBackdrop className="absolute inset-0 -z-20" colors={["#0b1220", "#1d4ed8", "#0ea5e9", "#4f46e5", "#0b1220"]} />
      )}
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#0b1220]/90 via-[#0b1220]/55 to-transparent" />

      <div className="flex flex-wrap items-center gap-5 p-6 sm:p-8">
        <div className="relative">
          {talent.avatarUrl ? (
            <Image src={talent.avatarUrl} alt="" width={84} height={84} className="size-[84px] rounded-full object-cover ring-4 ring-white/25" />
          ) : (
            <span className="grid size-[84px] place-items-center rounded-full bg-white/15 text-2xl font-semibold ring-4 ring-white/25 backdrop-blur">{initials}</span>
          )}
          <span
            className={cn("absolute bottom-1 right-1 size-4 rounded-full border-2 border-[#0b1220]", talent.acceptingRequests ? "bg-emerald-400" : "bg-slate-400")}
            title={talent.acceptingRequests ? "Active" : "Offline"}
          />
        </div>

        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium uppercase tracking-[0.14em] text-white/70">{eyebrow}</p>
          <h1 className="mt-1 text-2xl font-semibold leading-tight tracking-tight sm:text-[1.9rem]">{greeting}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-white/80">
            <span className="inline-flex items-center gap-1.5">
              <Star className="size-4 fill-amber-300 text-amber-300" aria-hidden />
              {talent.ratingCount >= MIN_RATING_ORDERS ? `${talent.ratingAvg.toFixed(1)} · ${talent.ratingCount} reviews` : "New on HEYLO"}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="relative flex size-2">
                {talent.acceptingRequests && <span className="ping-soft absolute inset-0 rounded-full bg-emerald-400" />}
                <span className={cn("relative size-2 rounded-full", talent.acceptingRequests ? "bg-emerald-400" : "bg-slate-400")} />
              </span>
              {talent.acceptingRequests ? "Active" : "Offline"}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link href={`/t/${talent.slug}`} className={buttonClass("outline", "h-9 gap-1.5 border-white/30 bg-white/10 px-3 text-xs text-white hover:bg-white/20")}>
            View public page <ExternalLink className="size-3.5" aria-hidden />
          </Link>
          <CopyLinkButton path={`/t/${talent.slug}`} />
          <Link href="/studio/profile" className={buttonClass("outline", "h-9 gap-1.5 border-white/30 bg-white/10 px-3 text-xs text-white hover:bg-white/20")}>
            Edit profile
          </Link>
        </div>
      </div>
    </section>
  );
}
