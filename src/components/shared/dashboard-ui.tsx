import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { CountUp, Sparkline, Spotlight, Tilt } from "./motion-ui";

// Building blocks shared by the admin and studio dashboards.

export type Tone = "blue" | "emerald" | "amber" | "violet" | "rose" | "sky";

/** Colour recipes per tone: card wash, icon chip, big decorative shape, sparkline colour. */
export const TONES: Record<Tone, { card: string; chip: string; shape: string; spark: string; text: string }> = {
  blue: { card: "from-blue-500/[0.12] via-blue-500/[0.04]", chip: "from-blue-500 to-indigo-500", shape: "text-blue-500/20", spark: "text-blue-500", text: "text-blue-600 dark:text-blue-300" },
  emerald: { card: "from-emerald-500/[0.13] via-emerald-500/[0.04]", chip: "from-emerald-400 to-teal-500", shape: "text-emerald-500/20", spark: "text-emerald-500", text: "text-emerald-600 dark:text-emerald-300" },
  amber: { card: "from-amber-400/[0.16] via-amber-400/[0.05]", chip: "from-amber-400 to-orange-500", shape: "text-amber-500/25", spark: "text-amber-500", text: "text-amber-600 dark:text-amber-300" },
  violet: { card: "from-violet-500/[0.13] via-violet-500/[0.04]", chip: "from-violet-500 to-fuchsia-500", shape: "text-violet-500/20", spark: "text-violet-500", text: "text-violet-600 dark:text-violet-300" },
  rose: { card: "from-rose-500/[0.13] via-rose-500/[0.04]", chip: "from-rose-500 to-pink-500", shape: "text-rose-500/20", spark: "text-rose-500", text: "text-rose-600 dark:text-rose-300" },
  sky: { card: "from-sky-500/[0.13] via-sky-500/[0.04]", chip: "from-sky-400 to-cyan-500", shape: "text-sky-500/20", spark: "text-sky-500", text: "text-sky-600 dark:text-sky-300" },
};

export function PageTitle({ title, subtitle, eyebrow, action }: { title: string; subtitle?: string; eyebrow?: string; action?: React.ReactNode }) {
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-3">
      <div>
        {eyebrow && <p className="mb-1 text-xs font-medium uppercase tracking-[0.12em] text-muted">{eyebrow}</p>}
        <h1 className="text-[1.65rem] font-semibold leading-tight tracking-tight text-fg">{title}</h1>
        {subtitle && <p className="mt-1 max-w-xl text-sm text-muted">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function Panel({
  title,
  action,
  className,
  children,
}: {
  title?: string;
  action?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  const flush = Boolean(className?.split(/\s+/).includes("p-0"));
  return (
    <Spotlight as="section" className={cn("min-w-0 rounded-2xl border border-border bg-surface/80 p-4 shadow-sm backdrop-blur-sm sm:p-5", className)}>
      {(title || action) && (
        <div className={cn("mb-4 flex flex-wrap items-center justify-between gap-2 sm:gap-3", flush && "px-4 pt-4 sm:px-5 sm:pt-5")}>
          {title && <h2 className="text-sm font-semibold text-fg">{title}</h2>}
          {action}
        </div>
      )}
      <div className="relative min-w-0">{children}</div>
    </Spotlight>
  );
}

/**
 * A headline number. Numeric values count up; pass `prefix` ("PKR ") for money. `trend` draws a
 * small sparkline from real daily data. Only `highlight` tiles get the accent edge.
 */
export function StatTile({
  label,
  value,
  prefix,
  note,
  href,
  highlight,
  trend,
  icon: Icon,
  tone = "blue",
}: {
  label: string;
  value: number | string;
  prefix?: string;
  note: string;
  href?: string;
  highlight?: boolean;
  trend?: number[];
  icon?: React.ComponentType<{ className?: string }>;
  tone?: Tone;
}) {
  const t = TONES[tone];
  const body = (
    <>
      <div className="flex items-start justify-between gap-2">
        <p className="text-[13px] font-medium text-muted">{label}</p>
        {Icon ? (
          <span className={cn("grid size-9 place-items-center rounded-xl bg-gradient-to-br text-white shadow-md transition group-hover:scale-110 group-hover:rotate-6", t.chip)}>
            <Icon className="size-[18px]" />
          </span>
        ) : (
          href && <ArrowUpRight className="size-4 text-muted opacity-0 transition group-hover:opacity-100" aria-hidden />
        )}
      </div>
      <div className="mt-2 flex items-end justify-between gap-3">
        <p className="text-[1.7rem] font-semibold leading-none tracking-tight text-fg">
          {typeof value === "number" ? <CountUp to={value} prefix={prefix} /> : value}
        </p>
        {trend && <Sparkline values={trend} className={t.spark} />}
      </div>
      <p className="mt-2 text-xs text-muted">{note}</p>
    </>
  );
  const className = cn(
    "group rounded-2xl border bg-gradient-to-br to-surface/80 shadow-sm backdrop-blur-sm transition duration-200",
    t.card,
    highlight ? "border-brand/50 shadow-[0_0_0_1px_color-mix(in_srgb,var(--brand)_25%,transparent),0_8px_24px_-12px_color-mix(in_srgb,var(--brand)_50%,transparent)]" : "border-border",
    href && "hover:border-brand/60",
  );
  const accent = highlight && <span className="absolute inset-y-0 left-0 w-[3px] bg-brand" aria-hidden />;
  return (
    <Tilt>
      <Spotlight className={className}>
        <svg className={cn("pointer-events-none absolute -bottom-6 -right-6 size-28 transition duration-500 group-hover:scale-125 group-hover:-rotate-12", t.shape)} viewBox="0 0 100 100" fill="currentColor" aria-hidden>
          <circle cx="62" cy="62" r="38" />
          <circle cx="30" cy="34" r="14" opacity=".6" />
          <rect x="6" y="64" width="22" height="22" rx="6" opacity=".45" transform="rotate(18 17 75)" />
        </svg>
        {accent}
        {href ? (
          <Link href={href} className="relative block p-4">
            {body}
          </Link>
        ) : (
          <div className="relative p-4">{body}</div>
        )}
      </Spotlight>
    </Tilt>
  );
}

export function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Karachi" });
}

export function EmptyState({ title, children, action }: { title: string; children?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-1 py-6 text-center sm:flex-row sm:gap-5 sm:text-left">
      <svg viewBox="0 0 120 90" className="h-20 w-28 shrink-0" fill="none" aria-hidden>
        <ellipse cx="60" cy="80" rx="42" ry="6" className="fill-fg/5" />
        <rect x="22" y="22" width="76" height="52" rx="12" className="fill-brand/15" />
        <rect x="30" y="14" width="76" height="52" rx="12" className="fill-surface stroke-brand/40" strokeWidth="2" />
        <circle cx="52" cy="40" r="9" className="fill-amber-400/80" />
        <path d="M42 58l12-10 9 7 11-13 14 16z" className="fill-emerald-400/70" />
        <circle cx="100" cy="18" r="6" className="fill-violet-400/70" />
        <circle cx="16" cy="60" r="4" className="fill-rose-400/70" />
      </svg>
      <div>
        <p className="text-sm font-semibold text-fg">{title}</p>
        {children && <p className="mt-0.5 max-w-md text-sm text-muted">{children}</p>}
        {action && <div className="mt-3">{action}</div>}
      </div>
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <div className="animate-pulse" aria-hidden>
      <div className="mb-2 h-3 w-20 rounded bg-surface-2" />
      <div className="mb-7 h-8 w-56 rounded bg-surface-2" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="h-[104px] rounded-xl border border-border bg-surface" />
        ))}
      </div>
      <div className="mt-6 h-64 rounded-xl border border-border bg-surface" />
    </div>
  );
}

/**
 * Coloured page header for the Studio tabs: tone gradient, watermark icon, drifting shapes, and
 * optional quick facts on the right. Replaces PageTitle where a tab deserves a bit of presence.
 */
export function PageBanner({
  title,
  subtitle,
  icon: Icon,
  tone = "blue",
  facts,
  children,
}: {
  title: string;
  subtitle?: string;
  icon: React.ComponentType<{ className?: string }>;
  tone?: Tone;
  facts?: { label: string; value: string | number }[];
  children?: React.ReactNode;
}) {
  return (
    <section className={cn("relative isolate mb-7 overflow-hidden rounded-3xl bg-gradient-to-br p-6 text-white shadow-lg sm:p-7", TONES[tone].chip)}>
      <Icon className="pointer-events-none absolute -right-4 -top-4 -z-10 size-44 -rotate-12 text-white/15" />
      <svg className="pointer-events-none absolute inset-0 -z-10 size-full opacity-40" aria-hidden>
        <defs>
          <pattern id={`dots-${tone}`} width="18" height="18" patternUnits="userSpaceOnUse">
            <circle cx="2" cy="2" r="1.2" fill="white" opacity=".35" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#dots-${tone})`} />
      </svg>
      <div className="blob-a pointer-events-none absolute -bottom-16 left-1/3 -z-10 size-48 rounded-full bg-white/20 blur-3xl" />
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div className="flex min-w-0 items-start gap-3 sm:gap-4">
          <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-white/20 ring-1 ring-white/30 backdrop-blur sm:size-12">
            <Icon className="size-5 sm:size-6" />
          </span>
          <div className="min-w-0">
            <h1 className="text-xl font-semibold leading-tight tracking-tight sm:text-2xl">{title}</h1>
            {subtitle && <p className="mt-1 max-w-md text-sm text-white/85">{subtitle}</p>}
          </div>
        </div>
        {facts && (
          <dl className="flex flex-wrap gap-2">
            {facts.map((f) => (
              <div key={f.label} className="min-w-20 rounded-xl bg-white/15 px-3 py-2 ring-1 ring-white/20 backdrop-blur">
                <dd className="text-lg font-semibold leading-none tabular-nums">{f.value}</dd>
                <dt className="mt-1 text-[11px] text-white/80">{f.label}</dt>
              </div>
            ))}
          </dl>
        )}
      </div>
      {children}
    </section>
  );
}

/** Small coloured section label with a dot, for headings inside a tab. */
export function SectionLabel({ tone = "blue", count, children }: { tone?: Tone; count?: number; children: React.ReactNode }) {
  return (
    <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-fg">
      <span className={cn("size-2.5 rounded-full bg-gradient-to-br", TONES[tone].chip)} />
      {children}
      {count !== undefined && <span className={cn("rounded-full px-2 py-0.5 text-xs tabular-nums", TONES[tone].text, "bg-surface-2")}>{count}</span>}
    </h2>
  );
}
