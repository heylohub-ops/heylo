/** Glowing elliptical "stage" with faint perspective grid lines radiating outward. */
export function StageRing({ className }: { className?: string }) {
  const cx = 300;
  const cy = 70;
  // Radiating grid lines: endpoints fanned around the lower half and sides.
  const rays = Array.from({ length: 19 }, (_, i) => {
    const angle = (Math.PI * i) / 18; // 0..π
    return { x: cx + Math.cos(angle) * 700, y: cy + Math.sin(angle) * 260 };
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
          <stop offset="0%" stopColor="#8b5cf6" stopOpacity="0.22" />
          <stop offset="70%" stopColor="#8b5cf6" stopOpacity="0.05" />
          <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="heylo-stage-stroke" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#c4b5fd" stopOpacity="0.35" />
          <stop offset="50%" stopColor="#e9d5ff" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#c4b5fd" stopOpacity="0.35" />
        </linearGradient>
        <radialGradient id="heylo-stage-fade" cx="50%" cy="39%" r="60%">
          <stop offset="0%" stopColor="#fff" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <mask id="heylo-stage-mask">
          <rect width="600" height="180" fill="url(#heylo-stage-fade)" />
          <ellipse cx={cx} cy={cy} rx="230" ry="58" fill="#000" />
        </mask>
        <filter id="heylo-stage-glow" x="-20%" y="-50%" width="140%" height="200%">
          <feGaussianBlur stdDeviation="6" />
        </filter>
      </defs>

      {/* Perspective grid */}
      <g mask="url(#heylo-stage-mask)" stroke="#a78bfa" strokeOpacity="0.28">
        {rays.map((p, i) => (
          <line key={i} x1={cx} y1={cy} x2={p.x} y2={p.y} vectorEffect="non-scaling-stroke" strokeWidth="1" />
        ))}
        {[1.35, 1.8, 2.4].map((s) => (
          <ellipse
            key={s}
            cx={cx}
            cy={cy}
            rx={230 * s}
            ry={58 * s}
            fill="none"
            vectorEffect="non-scaling-stroke"
            strokeWidth="1"
          />
        ))}
      </g>

      {/* Stage floor + ring */}
      <ellipse cx={cx} cy={cy} rx="230" ry="58" fill="url(#heylo-stage-fill)" />
      <ellipse
        cx={cx}
        cy={cy}
        rx="230"
        ry="58"
        fill="none"
        stroke="#a855f7"
        strokeWidth="6"
        strokeOpacity="0.7"
        filter="url(#heylo-stage-glow)"
      />
      <ellipse
        cx={cx}
        cy={cy}
        rx="230"
        ry="58"
        fill="none"
        stroke="url(#heylo-stage-stroke)"
        strokeWidth="2"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}
