"use client";

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Check,
  Download,
  Gift,
  Heart,
  Lock,
  Pause,
  Play,
  Search,
  Share2,
  ShieldCheck,
  Sparkles,
  Star,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { MotionConfig, motion, useReducedMotion, useScroll, useSpring } from "motion/react";
import { Spotlight } from "@/components/shared/motion-ui";
import { TalentPortrait } from "@/components/shared/talent-portrait";
import { howItWorks, talents } from "@/data/mock";
import { cn } from "@/lib/utils";

type StepTheme = {
  id: string;
  shortLabel: string;
  Icon: LucideIcon;
  badgeText: string;
  gradient: string;
  glow: string;
  ring: string;
  accentText: string;
  pillBg: string;
  checkBg: string;
  bullets: string[];
  cta: { label: string; href: string };
};

const STEP_META: StepTheme[] = [
  {
    id: "step-01",
    shortLabel: "Find",
    Icon: Search,
    badgeText: "Discover",
    gradient: "from-blue-600 via-blue-500 to-sky-400",
    glow: "bg-blue-500/20",
    ring: "border-blue-500/40",
    accentText: "text-blue-600 dark:text-sky-400",
    pillBg: "bg-blue-500/10 text-blue-600 dark:text-sky-300 border-blue-500/25",
    checkBg: "bg-blue-500/15 text-blue-600 dark:text-sky-300",
    bullets: [
      "Browse actors, cricketers, singers, comedians & creators",
      "Check verified badges, ratings & transparent PKR pricing",
      "Filter by 1-hour instant delivery for last-minute surprises",
    ],
    cta: { label: "Explore stars", href: "/browse" },
  },
  {
    id: "step-02",
    shortLabel: "Personalise",
    Icon: Gift,
    badgeText: "Customise",
    gradient: "from-violet-500 via-purple-500 to-fuchsia-500",
    glow: "bg-violet-500/20",
    ring: "border-violet-500/40",
    accentText: "text-violet-600 dark:text-violet-300",
    pillBg: "bg-violet-500/10 text-violet-600 dark:text-violet-300 border-violet-500/25",
    checkBg: "bg-violet-500/15 text-violet-600 dark:text-violet-300",
    bullets: [
      "Pick the occasion — birthday, pep talk, Eid, roast & more",
      "Share names, pronunciation notes & inside jokes they'll love",
      "Choose standard turnaround or rush 1-hour delivery",
    ],
    cta: { label: "Browse categories", href: "/categories" },
  },
  {
    id: "step-03",
    shortLabel: "Book",
    Icon: ShieldCheck,
    badgeText: "Protected",
    gradient: "from-emerald-500 via-teal-500 to-cyan-400",
    glow: "bg-emerald-500/20",
    ring: "border-emerald-500/40",
    accentText: "text-emerald-600 dark:text-emerald-300",
    pillBg: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-300 border-emerald-500/25",
    checkBg: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300",
    bullets: [
      "Pay effortlessly with JazzCash, easypaisa, Raast or card",
      "Track every stage live from request sent to recording",
      "Automatic full refund if a star can't fulfil in time",
    ],
    cta: { label: "See instant stars", href: "/browse?instant=1" },
  },
  {
    id: "step-04",
    shortLabel: "Magic",
    Icon: Play,
    badgeText: "Keep forever",
    gradient: "from-amber-600 via-orange-500 to-rose-500",
    glow: "bg-amber-500/20",
    ring: "border-amber-500/40",
    accentText: "text-amber-600 dark:text-amber-300",
    pillBg: "bg-amber-500/10 text-amber-600 dark:text-amber-300 border-amber-500/25",
    checkBg: "bg-amber-500/15 text-amber-600 dark:text-amber-300",
    bullets: [
      "Get notified the moment your personalised video drops",
      "Watch in HD, download the file & keep it forever",
      "Share a private link or record their priceless reaction",
    ],
    cta: { label: "Find a star now", href: "/browse" },
  },
];

type Point = { x: number; y: number };

function buildCurvePath(points: Point[]): string {
  if (points.length < 2) return "";
  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1];
    const curr = points[i];
    const dy = curr.y - prev.y;
    const cp1x = prev.x;
    const cp1y = prev.y + dy * 0.55;
    const cp2x = curr.x;
    const cp2y = curr.y - dy * 0.55;
    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${curr.x.toFixed(1)} ${curr.y.toFixed(1)}`;
  }
  return d;
}

const PREVIEW_CATEGORIES = [
  { key: "actors", label: "Actors", slug: "aryan-khan" },
  { key: "cricketers", label: "Cricketers", slug: "saad-qureshi" },
  { key: "singers", label: "Singers", slug: "ayesha-malik" },
  { key: "creators", label: "Creators", slug: "hania-mir" },
] as const;

function StepOneVisual() {
  const [selected, setSelected] = useState<(typeof PREVIEW_CATEGORIES)[number]["key"]>("actors");
  const current = PREVIEW_CATEGORIES.find((c) => c.key === selected) ?? PREVIEW_CATEGORIES[0];
  const star = talents.find((t) => t.slug === current.slug) ?? talents[0];

  return (
    <Spotlight className="rounded-3xl border border-border bg-surface p-5 shadow-sm sm:p-6">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 rounded-full border border-border bg-surface-2 px-3 py-1.5 text-xs text-muted">
          <Search className="size-3.5 text-brand" aria-hidden />
          <span>Search actors, singers, cricketers...</span>
        </div>
        <span className="hidden rounded-full bg-blue-500/10 px-2.5 py-1 text-[11px] font-semibold text-blue-600 dark:text-sky-300 sm:inline-flex">
          Try clicking
        </span>
      </div>

      <div className="mt-3.5 flex flex-wrap gap-1.5" role="tablist" aria-label="Sample star categories">
        {PREVIEW_CATEGORIES.map((cat) => {
          const isSelected = cat.key === selected;
          return (
            <button
              key={cat.key}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setSelected(cat.key)}
              className={cn(
                "rounded-full border px-3 py-1 text-xs font-semibold transition",
                isSelected
                  ? "border-brand bg-brand text-white shadow-sm dark:text-slate-950"
                  : "border-border bg-surface-2 text-muted hover:border-brand/50 hover:text-fg",
              )}
            >
              {cat.label}
            </button>
          );
        })}
      </div>

      <div className="mt-4 flex items-center gap-4 rounded-2xl border border-border/80 bg-surface-2/80 p-3.5 transition">
        <div className="relative size-20 shrink-0 overflow-hidden rounded-xl border border-border sm:size-24">
          <TalentPortrait src={star.avatarUrl} alt={star.name} sizes="96px" />
          {star.urgentAvailable && (
            <span className="absolute bottom-1.5 left-1.5 inline-flex items-center gap-0.5 rounded-full bg-amber-500 px-1.5 py-0.5 text-[10px] font-bold text-slate-950 shadow">
              <Zap className="size-2.5 fill-current" aria-hidden />
              1hr
            </span>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <p className="truncate text-base font-bold text-fg">{star.name}</p>
            {star.verified && <BadgeCheck className="size-4 shrink-0 text-brand" aria-label="Verified" />}
          </div>
          <p className="text-xs text-muted">{star.categoryLabel}</p>
          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-fg">
              <Star className="size-3.5 fill-amber-400 text-amber-400" aria-hidden />
              {star.rating.toFixed(1)}
              <span className="font-normal text-muted">({star.reviewCount})</span>
            </span>
            <span className="rounded-lg bg-surface px-2.5 py-1 text-xs font-bold text-fg shadow-xs tabular-nums">
              PKR {star.price.toLocaleString("en-PK")}
            </span>
          </div>
        </div>
      </div>
    </Spotlight>
  );
}

const OCCASION_SAMPLES = [
  {
    key: "birthday",
    label: "Birthday",
    recipient: "Zara (turning 24!)",
    note: "\"She just passed her medical finals — please hype her up and mention her cat Milo!\"",
  },
  {
    key: "pep-talk",
    label: "Pep talk",
    recipient: "Hamza",
    note: "\"He's playing his district cricket trials tomorrow morning. Give him a fearless send-off!\"",
  },
  {
    key: "eid",
    label: "Eid",
    recipient: "Ammi & Abu",
    note: "\"Spending Eid away from home this year — wish them Eid Mubarak from London!\"",
  },
  {
    key: "roast",
    label: "Roast",
    recipient: "Bilal",
    note: "\"He still thinks he makes the best chai in the office. Kindly humble him!\"",
  },
] as const;

function StepTwoVisual() {
  const [occ, setOcc] = useState<(typeof OCCASION_SAMPLES)[number]["key"]>("birthday");
  const [instant, setInstant] = useState(false);
  const current = OCCASION_SAMPLES.find((o) => o.key === occ) ?? OCCASION_SAMPLES[0];

  return (
    <Spotlight className="rounded-3xl border border-border bg-surface p-5 shadow-sm sm:p-6">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-muted">Personalisation brief</span>
        <button
          type="button"
          onClick={() => setInstant((v) => !v)}
          className={cn(
            "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-bold transition",
            instant
              ? "border-amber-500/50 bg-amber-500/15 text-amber-600 dark:text-amber-300"
              : "border-border bg-surface-2 text-muted hover:text-fg",
          )}
        >
          <Zap className={cn("size-3", instant && "fill-current")} aria-hidden />
          {instant ? "1hr Instant ON" : "Standard delivery"}
        </button>
      </div>

      <div className="mt-3.5 flex flex-wrap gap-1.5" role="tablist" aria-label="Sample occasions">
        {OCCASION_SAMPLES.map((item) => {
          const active = item.key === occ;
          return (
            <button
              key={item.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setOcc(item.key)}
              className={cn(
                "rounded-full border px-3 py-1 text-xs font-semibold transition",
                active
                  ? "border-violet-500 bg-violet-500 text-white shadow-sm"
                  : "border-border bg-surface-2 text-muted hover:border-violet-400/50 hover:text-fg",
              )}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      <div className="mt-4 space-y-2.5 rounded-2xl border border-border/80 bg-surface-2/80 p-4">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="text-muted">Who is this for?</span>
          <span className="rounded-md bg-violet-500/10 px-2 py-0.5 font-semibold text-violet-600 dark:text-violet-300">
            {current.recipient}
          </span>
        </div>
        <div className="border-t border-border/60 pt-2.5">
          <p className="text-[11px] font-medium uppercase tracking-wider text-muted">Your note to the star</p>
          <p className="mt-1 text-sm italic leading-relaxed text-fg">{current.note}</p>
        </div>
      </div>
    </Spotlight>
  );
}

const PAYMENT_OPTIONS = [
  { id: "jazzcash", name: "JazzCash", hint: "Instant mobile wallet" },
  { id: "easypaisa", name: "easypaisa", hint: "Instant mobile wallet" },
  { id: "raast", name: "Raast", hint: "Zero-fee bank transfer" },
  { id: "card", name: "Visa / Mastercard", hint: "Local & international" },
] as const;

function StepThreeVisual() {
  const [method, setMethod] = useState<(typeof PAYMENT_OPTIONS)[number]["id"]>("jazzcash");
  const activeMethod = PAYMENT_OPTIONS.find((m) => m.id === method) ?? PAYMENT_OPTIONS[0];

  return (
    <Spotlight className="rounded-3xl border border-border bg-surface p-5 shadow-sm sm:p-6">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-300">
          <Lock className="size-3" aria-hidden />
          Buyer-protected checkout
        </span>
        <span className="text-xs font-medium text-muted">PKR · Instant</span>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2" role="radiogroup" aria-label="Payment methods">
        {PAYMENT_OPTIONS.map((opt) => {
          const selected = opt.id === method;
          return (
            <button
              key={opt.id}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => setMethod(opt.id)}
              className={cn(
                "flex flex-col items-start rounded-xl border px-3 py-2.5 text-left transition",
                selected
                  ? "border-emerald-500 bg-emerald-500/10 shadow-xs"
                  : "border-border bg-surface-2/70 hover:border-emerald-500/40",
              )}
            >
              <span className={cn("text-xs font-bold", selected ? "text-emerald-600 dark:text-emerald-300" : "text-fg")}>
                {opt.name}
              </span>
              <span className="mt-0.5 text-[11px] text-muted">{opt.hint}</span>
            </button>
          );
        })}
      </div>

      <div className="mt-4 flex items-center justify-between gap-3 rounded-2xl border border-border/80 bg-surface-2/80 px-4 py-3">
        <div className="flex items-center gap-2.5">
          <span className="grid size-8 shrink-0 place-items-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-300">
            <ShieldCheck className="size-4" aria-hidden />
          </span>
          <div>
            <p className="text-xs font-bold text-fg">Secured via {activeMethod.name}</p>
            <p className="text-[11px] text-muted">100% refund if not delivered in time</p>
          </div>
        </div>
        <span className="hidden rounded-full bg-emerald-500 px-2 py-0.5 text-[10px] font-bold text-white sm:inline-block">
          Protected
        </span>
      </div>
    </Spotlight>
  );
}

function StepFourVisual() {
  const [playing, setPlaying] = useState(false);
  const [liked, setLiked] = useState(true);
  const reduce = useReducedMotion();

  return (
    <Spotlight className="rounded-3xl border border-border bg-surface p-5 shadow-sm sm:p-6">
      <div className="relative overflow-hidden rounded-2xl border border-border/80 bg-slate-950 p-5 text-white">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-12 -top-12 size-44 rounded-full bg-amber-500/25 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-10 -left-10 size-40 rounded-full bg-blue-500/20 blur-3xl"
        />

        <div className="relative flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-2.5 py-1 text-[11px] font-bold text-emerald-300">
            <span className="size-1.5 rounded-full bg-emerald-400" />
            Moment delivered
          </span>
          <span className="text-[11px] font-medium text-slate-300">HD · Yours forever</span>
        </div>

        <div className="relative my-6 flex items-center gap-4">
          <button
            type="button"
            onClick={() => setPlaying((v) => !v)}
            aria-label={playing ? "Pause preview" : "Play preview"}
            className="grid size-14 shrink-0 place-items-center rounded-full bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950 shadow-lg shadow-amber-500/30 transition hover:scale-105 active:scale-95"
          >
            {playing ? <Pause className="size-6 fill-current" /> : <Play className="ml-0.5 size-6 fill-current" />}
          </button>

          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-white">
              {playing ? "Playing Zara's Birthday Shoutout..." : "Happy 24th Birthday, Zara!"}
            </p>
            <div className="mt-2.5 flex h-6 items-end gap-1" aria-hidden>
              {[38, 72, 54, 92, 65, 84, 48, 95, 62, 76, 44, 88, 60, 74, 40].map((h, idx) => (
                <span
                  key={idx}
                  style={{ height: `${playing && !reduce ? ((idx % 3) * 24 + 34) : h}%` }}
                  className={cn(
                    "w-1.5 flex-1 rounded-full transition-all duration-300",
                    playing ? "bg-amber-400" : "bg-white/30",
                  )}
                />
              ))}
            </div>
          </div>
        </div>

        <div className="relative flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3.5 text-xs">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-white">
              <Download className="size-3" aria-hidden />
              Download
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-white">
              <Share2 className="size-3" aria-hidden />
              Share link
            </span>
          </div>
          <button
            type="button"
            onClick={() => setLiked((v) => !v)}
            aria-label="Toggle favourite reaction"
            className={cn(
              "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold transition",
              liked ? "bg-rose-500/25 text-rose-300" : "bg-white/10 text-slate-300",
            )}
          >
            <Heart className={cn("size-3.5", liked && "fill-current")} aria-hidden />
            {liked ? "Replayed 20x" : "Love it"}
          </button>
        </div>
      </div>
    </Spotlight>
  );
}

const STEP_VISUALS = [StepOneVisual, StepTwoVisual, StepThreeVisual, StepFourVisual] as const;

export function HowItWorksTrail() {
  const gradId = useId();
  const glowId = useId();
  const reduce = useReducedMotion();
  const trailRef = useRef<HTMLDivElement>(null);
  const startRef = useRef<HTMLDivElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const nodeRefs = useRef<(HTMLDivElement | null)[]>([]);
  const stepRefs = useRef<(HTMLElement | null)[]>([]);

  const [pathD, setPathD] = useState("");
  const [svgSize, setSvgSize] = useState({ width: 0, height: 0 });
  const [activeStep, setActiveStep] = useState(0);

  const { scrollYProgress } = useScroll({
    target: trailRef,
    offset: ["start 65%", "end 78%"],
  });
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 110,
    damping: 26,
    restDelta: 0.001,
  });

  const measureTrail = useCallback(() => {
    const container = trailRef.current;
    if (!container) return;
    const cRect = container.getBoundingClientRect();

    const getCenter = (el: HTMLElement | null): Point | null => {
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return {
        x: r.left - cRect.left + r.width / 2,
        y: r.top - cRect.top + r.height / 2,
      };
    };

    const pts: Point[] = [];
    const s = getCenter(startRef.current);
    if (s) pts.push(s);
    for (let i = 0; i < howItWorks.length; i++) {
      const p = getCenter(nodeRefs.current[i]);
      if (p) pts.push(p);
    }
    const e = getCenter(endRef.current);
    if (e) pts.push(e);

    setSvgSize({ width: cRect.width, height: cRect.height });
    setPathD(buildCurvePath(pts));
  }, []);

  useLayoutEffect(() => {
    measureTrail();
  }, [measureTrail]);

  useEffect(() => {
    const container = trailRef.current;
    if (!container) return;

    const ro = new ResizeObserver(() => measureTrail());
    ro.observe(container);
    window.addEventListener("resize", measureTrail);

    // Re-measure once after first paint in case fonts/images shifted layout.
    const raf = requestAnimationFrame(measureTrail);

    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measureTrail);
      cancelAnimationFrame(raf);
    };
  }, [measureTrail]);

  useEffect(() => {
    const els = stepRefs.current.filter((el): el is HTMLElement => el !== null);
    if (els.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const idx = els.indexOf(entry.target as HTMLElement);
            if (idx !== -1) setActiveStep(idx);
          }
        }
      },
      { rootMargin: "-35% 0px -45% 0px", threshold: 0.1 },
    );

    els.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const jumpTo = (id: string, index: number) => {
    setActiveStep(index);
    document.getElementById(id)?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
  };

  return (
    <MotionConfig reducedMotion="user">
      {/* Floating step-jumper progress bar */}
      <div className="sticky top-[4.5rem] z-30 mx-auto mb-12 flex justify-center px-4 sm:mb-16">
        <nav
          aria-label="Step trail progress"
          className="inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-full border border-border/90 bg-surface/90 p-1.5 shadow-lg shadow-black/5 backdrop-blur-md no-scrollbar dark:shadow-black/35"
        >
          {howItWorks.map((item, idx) => {
            const meta = STEP_META[idx];
            const isActive = activeStep === idx;
            return (
              <button
                key={item.step}
                type="button"
                onClick={() => jumpTo(meta.id, idx)}
                className={cn(
                  "relative inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition sm:px-4",
                  isActive ? "text-white" : "text-muted hover:text-fg",
                )}
              >
                {isActive && (
                  <motion.span
                    layoutId="how-it-works-active-pill"
                    transition={{ type: "spring", stiffness: 380, damping: 32 }}
                    className={cn("absolute inset-0 rounded-full bg-gradient-to-r shadow-sm", meta.gradient)}
                  />
                )}
                <span className="relative z-10 font-mono text-[11px] opacity-80">{item.step}</span>
                <span className="relative z-10">{meta.shortLabel}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Winding 4-step trail */}
      <div ref={trailRef} className="relative mx-auto max-w-6xl pb-6">
        {/* Continuous SVG Trail Layer */}
        {pathD && svgSize.width > 0 && (
          <svg
            aria-hidden
            viewBox={`0 0 ${svgSize.width} ${svgSize.height}`}
            className="pointer-events-none absolute inset-0 size-full overflow-visible"
            fill="none"
          >
            <defs>
              <linearGradient id={gradId} x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#2563eb" />
                <stop offset="35%" stopColor="#8b5cf6" />
                <stop offset="68%" stopColor="#10b981" />
                <stop offset="100%" stopColor="#f59e0b" />
              </linearGradient>
              <filter id={glowId} x="-20%" y="-10%" width="140%" height="120%">
                <feGaussianBlur stdDeviation="7" />
              </filter>
            </defs>

            {/* Dotted base guide */}
            <path
              d={pathD}
              stroke="var(--border)"
              strokeWidth={2}
              strokeDasharray="6 8"
              strokeLinecap="round"
              opacity={0.7}
            />

            {/* Soft outer glow */}
            <motion.path
              d={pathD}
              stroke={`url(#${gradId})`}
              strokeWidth={10}
              strokeLinecap="round"
              strokeOpacity={0.28}
              filter={`url(#${glowId})`}
              style={reduce ? undefined : { pathLength: smoothProgress }}
            />

            {/* Crisp gradient path that draws as you scroll */}
            <motion.path
              d={pathD}
              stroke={`url(#${gradId})`}
              strokeWidth={3.5}
              strokeLinecap="round"
              style={reduce ? undefined : { pathLength: smoothProgress }}
            />
          </svg>
        )}

        {/* Trail origin anchor */}
        <div className="mb-10 flex items-center gap-3 pl-2.5 sm:pl-3 lg:mb-14 lg:justify-center lg:pl-0">
          <div className="relative z-10 inline-flex items-center gap-2.5 rounded-full border border-border bg-surface py-1.5 pl-2 pr-3.5 text-[11px] font-semibold uppercase tracking-widest text-muted shadow-xs lg:px-3.5">
            <div ref={startRef} className="relative flex size-2.5 shrink-0 items-center justify-center">
              <span className="ping-soft absolute inline-flex size-full rounded-full bg-brand opacity-75" />
              <span className="relative inline-flex size-2.5 rounded-full bg-brand" />
            </div>
            <span>Start the journey</span>
          </div>
        </div>

        {/* The 4 spread-out stations */}
        <ol className="space-y-20 sm:space-y-28 lg:space-y-36">
          {howItWorks.map((item, i) => {
            const meta = STEP_META[i];
            const Icon = meta.Icon;
            const Visual = STEP_VISUALS[i];
            const copyFirst = i % 2 === 0;
            const isCurrent = activeStep === i;

            return (
              <li
                key={item.step}
                id={meta.id}
                ref={(el) => {
                  stepRefs.current[i] = el;
                }}
                className="relative scroll-mt-36 pl-14 sm:pl-16 lg:pl-0"
              >
                <div className="grid items-center gap-6 lg:grid-cols-[minmax(0,1fr)_8.5rem_minmax(0,1fr)] lg:gap-4">
                  {/* Mobile left-rail milestone node */}
                  <div
                    className={cn(
                      "absolute left-0 top-6 z-10 lg:static lg:order-2 lg:flex lg:justify-center",
                    )}
                  >
                    <div
                      ref={(el) => {
                        nodeRefs.current[i] = el;
                      }}
                      className={cn(
                        "relative grid size-11 place-items-center rounded-full border-2 bg-surface transition-all duration-500 sm:size-12 lg:size-14",
                        meta.ring,
                        copyFirst ? "lg:-translate-x-10" : "lg:translate-x-10",
                        isCurrent && "scale-110 shadow-xl",
                      )}
                    >
                      {isCurrent && (
                        <span
                          aria-hidden
                          className={cn("ping-soft absolute -inset-1 rounded-full border-2", meta.ring)}
                        />
                      )}
                      <span
                        className={cn(
                          "grid size-8 place-items-center rounded-full bg-gradient-to-br text-white shadow-inner sm:size-9 lg:size-10",
                          meta.gradient,
                        )}
                      >
                        <Icon className="size-4 lg:size-5" aria-hidden />
                      </span>
                    </div>
                  </div>

                  {/* Story Card */}
                  <motion.div
                    initial={{ opacity: 0, y: 28 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: "0px 0px -90px 0px" }}
                    transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                    className={cn(
                      "relative",
                      copyFirst ? "lg:order-1 lg:pr-4" : "lg:order-3 lg:pl-4",
                    )}
                  >
                    <div
                      aria-hidden
                      className={cn(
                        "pointer-events-none absolute -inset-6 -z-10 rounded-full blur-3xl transition-opacity duration-700",
                        meta.glow,
                        isCurrent ? "opacity-75" : "opacity-30",
                      )}
                    />

                    <Spotlight className="rounded-3xl border border-border bg-surface p-6 shadow-sm sm:p-8">
                      <div className="flex items-center justify-between gap-3">
                        <span
                          className={cn(
                            "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold",
                            meta.pillBg,
                          )}
                        >
                          <span>Step {item.step}</span>
                          <span aria-hidden>·</span>
                          <span>{meta.badgeText}</span>
                        </span>
                        <span
                          aria-hidden
                          className="select-none text-4xl font-black tracking-tight text-fg/10 sm:text-5xl"
                        >
                          {item.step}
                        </span>
                      </div>

                      <h2 className="mt-5 text-2xl font-extrabold tracking-tight text-fg sm:text-3xl">
                        {item.title}
                      </h2>

                      <p className="mt-3 text-base leading-relaxed text-muted">{item.body}</p>

                      <ul className="mt-5 space-y-2.5 border-t border-border/70 pt-5">
                        {meta.bullets.map((bullet) => (
                          <li key={bullet} className="flex items-start gap-2.5 text-sm text-fg/90">
                            <span
                              className={cn(
                                "mt-0.5 grid size-5 shrink-0 place-items-center rounded-full",
                                meta.checkBg,
                              )}
                            >
                              <Check className="size-3" strokeWidth={3} aria-hidden />
                            </span>
                            <span>{bullet}</span>
                          </li>
                        ))}
                      </ul>

                      <div className="mt-6">
                        <Link
                          href={meta.cta.href}
                          className={cn(
                            "inline-flex items-center gap-1.5 text-sm font-bold transition hover:gap-2.5",
                            meta.accentText,
                          )}
                        >
                          {meta.cta.label}
                          <ArrowRight className="size-4" aria-hidden />
                        </Link>
                      </div>
                    </Spotlight>
                  </motion.div>

                  {/* Interactive Preview Card */}
                  <motion.div
                    initial={{ opacity: 0, y: 32 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: "0px 0px -90px 0px" }}
                    transition={{ duration: 0.65, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
                    className={cn(
                      "relative",
                      copyFirst ? "lg:order-3 lg:pl-4" : "lg:order-1 lg:pr-4",
                    )}
                  >
                    <Visual />
                  </motion.div>
                </div>
              </li>
            );
          })}
        </ol>

        {/* Trail destination anchor */}
        <div className="mt-16 flex items-center gap-3 pl-2 sm:mt-20 sm:pl-2.5 lg:mt-24 lg:justify-center lg:pl-0">
          <div className="relative z-10 inline-flex items-center gap-2.5 rounded-full border border-amber-500/40 bg-surface py-2 pl-2 pr-4 text-xs font-bold text-fg shadow-md lg:px-4">
            <div ref={endRef} className="grid size-4 shrink-0 place-items-center">
              <Sparkles className="size-4 text-accent" aria-hidden />
            </div>
            <span>Your moment is ready</span>
          </div>
        </div>
      </div>
    </MotionConfig>
  );
}
