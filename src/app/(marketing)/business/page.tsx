import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, EyeOff, Lock, Sparkles } from "lucide-react";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { Container } from "@/components/shared/container";
import { ShaderBackdrop } from "@/components/shared/shader-backdrop";
import { buttonClass } from "@/components/ui/button";
import { VaultNotify } from "@/features/business/components/vault-notify";

export const metadata: Metadata = {
  title: "For Business — Coming Soon | HEYLO",
  description: "Something extraordinary is arriving in HEYLO Phase 2. Stay tuned.",
};

const SEALED_DOSSIERS = [
  {
    code: "FILE // 01",
    label: "Brand & Launch Moments",
    redacted: "████████ ███████ ██ █████",
    hint: "Unveiling in Phase 2",
  },
  {
    code: "FILE // 02",
    label: "Team & Milestone Drops",
    redacted: "███████ ████ ██ ██████████",
    hint: "Access restricted",
  },
  {
    code: "FILE // 03",
    label: "Private Studio Clearance",
    redacted: "████ █████ ██████ ████████",
    hint: "Encrypted preview",
  },
] as const;

export default function BusinessPage() {
  return (
    <section className="relative flex flex-1 flex-col overflow-hidden bg-slate-950 text-white">
      <ShaderBackdrop className="pointer-events-none absolute inset-0 opacity-45" />

      {/* Atmospheric spotlight + subtle vignette */}
      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-16 size-[36rem] -translate-x-1/2 rounded-full bg-brand/25 blur-[140px]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-32 right-0 size-[28rem] rounded-full bg-accent/20 blur-[140px]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_25%,rgba(2,6,23,0.88)_100%)]"
      />

      <Container className="relative z-10 flex flex-1 flex-col justify-between py-10 sm:py-16">
        <div>
          <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "For business" }]} />
        </div>

        <div className="mx-auto my-10 max-w-3xl text-center sm:my-14">
          <div className="inline-flex items-center gap-2.5 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-200 backdrop-blur">
            <span className="relative flex size-2">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-brand opacity-75" />
              <span className="relative inline-flex size-2 rounded-full bg-brand" />
            </span>
            Phase 02 · Coming Soon
          </div>

          <h1 className="mt-6 text-4xl font-black tracking-tight text-white sm:text-6xl">
            Behind the velvet curtain,{" "}
            <span className="text-gradient">something incredible</span> is taking shape.
          </h1>

          <p className="mx-auto mt-5 max-w-xl text-sm leading-relaxed text-slate-300 sm:text-base">
            HEYLO for Business isn&apos;t open to the public yet. We&apos;re quietly forging the next chapter of how
            brands, teams and unforgettable moments collide. When it drops, nothing will look ordinary.
          </p>

          <div className="mt-8 flex justify-center">
            <VaultNotify />
          </div>

          <div className="mt-12 grid gap-4 text-left sm:grid-cols-3">
            {SEALED_DOSSIERS.map((item) => (
              <div
                key={item.code}
                className="group relative overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03] p-5 backdrop-blur-sm transition hover:border-brand/40 hover:bg-white/[0.05]"
              >
                <div className="flex items-center justify-between text-[11px] font-mono tracking-wider text-slate-400">
                  <span>{item.code}</span>
                  <Lock className="size-3.5 text-brand/80" aria-hidden />
                </div>
                <p className="mt-3 text-sm font-bold text-white">{item.label}</p>
                <p
                  aria-hidden
                  className="mt-2 select-none font-mono text-xs tracking-widest text-slate-500 blur-[2px] transition group-hover:blur-[1px]"
                >
                  {item.redacted}
                </p>
                <p className="mt-4 inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
                  <EyeOff className="size-3 text-slate-500" aria-hidden />
                  {item.hint}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-6 text-xs text-slate-400 sm:flex-row">
          <p className="inline-flex items-center gap-2">
            <Sparkles className="size-3.5 text-brand" aria-hidden />
            In the meantime, personal shout-outs are live across HEYLO.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/browse"
              className={buttonClass("outline", "h-9 border-white/15 bg-white/5 text-xs text-white hover:border-brand hover:text-white")}
            >
              Browse stars
            </Link>
            <Link href="/join" className={buttonClass("primary", "h-9 text-xs")}>
              Become a star
              <ArrowRight className="size-3.5" aria-hidden />
            </Link>
          </div>
        </div>
      </Container>
    </section>
  );
}
