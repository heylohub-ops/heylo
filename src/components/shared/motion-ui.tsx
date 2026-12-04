"use client";

import { useEffect, useId, useRef, useState } from "react";
import { animate, motion, useInView, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

/** A number that counts up the first time it scrolls into view. Honors reduced motion. */
export function CountUp({
  to,
  prefix = "",
  suffix = "",
  decimals = 0,
  className,
}: {
  to: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const reduce = useReducedMotion();
  const [shown, setShown] = useState(to);

  useEffect(() => {
    if (!inView || reduce) return;
    const controls = animate(0, to, { duration: 0.9, ease: [0.16, 1, 0.3, 1], onUpdate: setShown });
    return () => controls.stop();
  }, [inView, reduce, to]);

  const display = !inView || reduce ? to : shown;
  const text = display.toLocaleString("en-PK", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  return (
    <span ref={ref} className={cn("tabular-nums", className)}>
      {prefix}
      {text}
      {suffix}
    </span>
  );
}

/** Children fade and rise in one after another. Wrap each child in <StaggerItem>. */
export function Stagger({ children, className, delay = 0 }: { children: React.ReactNode; className?: string; delay?: number }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? false : "hidden"}
      animate="show"
      variants={{ hidden: {}, show: { transition: { staggerChildren: 0.05, delayChildren: delay } } }}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <motion.div
      className={className}
      variants={{ hidden: { opacity: 0, y: 8 }, show: { opacity: 1, y: 0, transition: { duration: 0.35, ease: [0.16, 1, 0.3, 1] } } }}
    >
      {children}
    </motion.div>
  );
}

function buildPath(values: number[], w: number, h: number, pad: number) {
  const max = Math.max(...values, 1);
  const step = values.length > 1 ? (w - pad * 2) / (values.length - 1) : 0;
  const pts = values.map((v, i) => [pad + i * step, h - pad - (v / max) * (h - pad * 2)] as const);
  // Smooth the line with midpoint quadratic curves.
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 1; i < pts.length; i++) {
    const [px, py] = pts[i - 1];
    const [x, y] = pts[i];
    d += ` Q${px},${py} ${(px + x) / 2},${(py + y) / 2}`;
  }
  const last = pts[pts.length - 1];
  d += ` T${last[0]},${last[1]}`;
  return { d, last, first: pts[0] };
}

/** Tiny trend line for stat tiles. Draws itself in. */
export function Sparkline({ values, className }: { values: number[]; className?: string }) {
  const reduce = useReducedMotion();
  if (values.length < 2 || values.every((v) => v === 0)) return null;
  const { d, last } = buildPath(values, 96, 28, 3);
  return (
    <svg viewBox="0 0 96 28" className={cn("h-7 w-24 text-brand", className)} fill="none" aria-hidden>
      <motion.path
        d={d}
        stroke="currentColor"
        strokeWidth={1.75}
        strokeLinecap="round"
        initial={reduce ? false : { pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.9, ease: "easeOut" }}
      />
      <circle cx={last[0]} cy={last[1]} r={2.5} fill="currentColor" />
    </svg>
  );
}

export type ChartPoint = { label: string; value: number };

/** Interactive area chart: hover or touch to read a day's value. Plain SVG, no chart library. */
export function AreaChart({ points, valuePrefix = "", className }: { points: ChartPoint[]; valuePrefix?: string; className?: string }) {
  const reduce = useReducedMotion();
  const gradId = useId();
  const [active, setActive] = useState<number | null>(null);
  const W = 640;
  const H = 180;
  const pad = 8;
  const values = points.map((p) => p.value);
  const max = Math.max(...values, 1);
  const step = points.length > 1 ? (W - pad * 2) / (points.length - 1) : 0;
  const xy = points.map((p, i) => [pad + i * step, H - pad - (p.value / max) * (H - pad * 2 - 12)] as const);
  const line = xy.map(([x, y], i) => `${i ? "L" : "M"}${x},${y}`).join(" ");
  const area = `${line} L${xy[xy.length - 1][0]},${H - pad} L${xy[0][0]},${H - pad} Z`;
  const cur = active ?? points.length - 1;
  const shown = points[cur];

  return (
    <div className={className}>
      <div className="mb-2 flex items-baseline justify-between gap-3">
        <p className="text-2xl font-semibold tracking-tight text-fg tabular-nums">
          {valuePrefix}
          {shown.value.toLocaleString("en-PK")}
        </p>
        <p className="text-xs text-muted">{shown.label}</p>
      </div>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-44 w-full touch-none text-brand"
        role="img"
        aria-label="Earnings over time"
        onPointerLeave={() => setActive(null)}
        onPointerMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const x = ((e.clientX - rect.left) / rect.width) * W;
          setActive(Math.min(points.length - 1, Math.max(0, Math.round((x - pad) / (step || 1)))));
        }}
      >
        <defs>
          <linearGradient id={gradId} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="currentColor" stopOpacity={0.22} />
            <stop offset="100%" stopColor="currentColor" stopOpacity={0} />
          </linearGradient>
        </defs>
        {[0.25, 0.5, 0.75].map((f) => (
          <line key={f} x1={0} x2={W} y1={H - pad - f * (H - pad * 2 - 12)} y2={H - pad - f * (H - pad * 2 - 12)} className="stroke-border" strokeDasharray="3 4" />
        ))}
        <motion.path d={area} fill={`url(#${gradId})`} initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.8 }} />
        <motion.path
          d={line}
          stroke="currentColor"
          strokeWidth={2}
          strokeLinejoin="round"
          strokeLinecap="round"
          fill="none"
          initial={reduce ? false : { pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 1, ease: "easeOut" }}
        />
        <line x1={xy[cur][0]} x2={xy[cur][0]} y1={0} y2={H - pad} className="stroke-border" />
        <circle cx={xy[cur][0]} cy={xy[cur][1]} r={4.5} className="fill-bg" stroke="currentColor" strokeWidth={2} />
      </svg>
    </div>
  );
}

/** Wraps content in a card whose glow follows the pointer. Pair with the .spotlight class. */
export function Spotlight({ children, className, as = "div" }: { children: React.ReactNode; className?: string; as?: "div" | "section" }) {
  const Tag = as;
  return (
    <Tag
      className={cn("spotlight", className)}
      onPointerMove={(e: React.PointerEvent<HTMLElement>) => {
        const r = e.currentTarget.getBoundingClientRect();
        e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
        e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
      }}
    >
      {children}
    </Tag>
  );
}

/** Gentle 3D tilt toward the pointer. Skipped for reduced motion and touch. */
export function Tilt({ children, className }: { children: React.ReactNode; className?: string }) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  return (
    <div
      ref={ref}
      className={cn("transition-transform duration-200 ease-out will-change-transform", className)}
      style={{ transformStyle: "preserve-3d" }}
      onPointerMove={(e) => {
        if (reduce || e.pointerType !== "mouse" || !ref.current) return;
        const r = ref.current.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        ref.current.style.transform = `perspective(800px) rotateX(${(-y * 5).toFixed(2)}deg) rotateY(${(x * 6).toFixed(2)}deg)`;
      }}
      onPointerLeave={() => {
        if (ref.current) ref.current.style.transform = "";
      }}
    >
      {children}
    </div>
  );
}
