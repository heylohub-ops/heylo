"use client";

import { MeshGradient } from "@paper-design/shaders-react";
import { useReducedMotion } from "motion/react";

const COLORS = ["#1d4ed8", "#38bdf8", "#6366f1", "#0ea5e9", "#e0f2fe"];

/** Slow, flowing WebGL mesh gradient. Static when the user prefers reduced motion. */
export function ShaderBackdrop({ className, colors = COLORS, speed = 0.35 }: { className?: string; colors?: string[]; speed?: number }) {
  const reduce = useReducedMotion();
  return (
    <div className={className} aria-hidden>
      <MeshGradient colors={colors} distortion={0.9} swirl={0.5} grainMixer={0.15} grainOverlay={0.05} speed={reduce ? 0 : speed} style={{ width: "100%", height: "100%" }} />
    </div>
  );
}
