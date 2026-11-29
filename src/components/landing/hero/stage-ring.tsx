/** Flattened blue stage line with faint perspective rays, sitting behind the cards. */
export function StageRing({ className }: { className?: string }) {
  const cx = 300;
  const cy = 112;
  const ry = 20;
  const rx = 230;
  // Rays fan out only a little so the ring stays low in the z-axis.
  const rays = Array.from({ length: 19 }, (_, i) => {
    const angle = (Math.PI * i) / 18; // 0..π
    return { x: cx + Math.cos(angle) * 700, y: cy + Math.sin(angle) * 130 };
  });

  return (
    <svg
      viewBox="0 0 600 180"
      preserveAspectRatio="none"
      aria-hidden
      focusable="false"
      className={className}
    >
      <defs>
        <radialGradient id="heylo-stage-fill" cx="50%" cy="40%" r="50%">
          <stop offset="0%" stopColor="#2563eb" stopOpacity="0.12" />
          <stop offset="70%" stopColor="#2563eb" stopOpacity="0.03" />
          <stop offset="100%" stopColor="#2563eb" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="heylo-stage-stroke" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#bfdbfe" stopOpacity="0.15" />
          <stop offset="50%" stopColor="#dbeafe" stopOpacity="0.65" />
          <stop offset="100%" stopColor="#bfdbfe" stopOpacity="0.15" />
        </linearGradient>
        <radialGradient id="heylo-stage-fade" cx="50%" cy="50%" r="60%">
          <stop offset="0%" stopColor="#fff" stopOpacity="0.75" />
          <stop offset="100%" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <mask id="heylo-stage-mask">
          <rect width="600" height="180" fill="url(#heylo-stage-fade)" />
          <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="#000" />
        </mask>
        <filter id="heylo-stage-glow" x="-20%" y="-50%" width="140%" height="200%">
          <feGaussianBlur stdDeviation="4" />
        </filter>
      </defs>

      {/* Perspective grid */}
      <g mask="url(#heylo-stage-mask)" stroke="#60a5fa" strokeOpacity="0.18">
        {rays.map((p, i) => (
          <line key={i} x1={cx} y1={cy} x2={p.x} y2={p.y} vectorEffect="non-scaling-stroke" strokeWidth="1" />
        ))}
        {[1.35, 1.8, 2.4].map((s) => (
          <ellipse
            key={s}
            cx={cx}
            cy={cy}
            rx={rx * s}
            ry={ry * s}
            fill="none"
            vectorEffect="non-scaling-stroke"
            strokeWidth="1"
          />
        ))}
      </g>

      {/* Stage floor + flat ring */}
      <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="url(#heylo-stage-fill)" />
      <ellipse
        cx={cx}
        cy={cy}
        rx={rx}
        ry={ry}
        fill="none"
        stroke="#3b82f6"
        strokeWidth="4"
        strokeOpacity="0.35"
        filter="url(#heylo-stage-glow)"
      />
      <ellipse
        cx={cx}
        cy={cy}
        rx={rx}
        ry={ry}
        fill="none"
        stroke="url(#heylo-stage-stroke)"
        strokeWidth="1.5"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}
