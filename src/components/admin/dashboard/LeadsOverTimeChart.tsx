'use client';

import { useId, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

/**
 * A gradient area chart, still built from plain SVG — no charting library.
 * The dataset is at most a few dozen points (one per day, for a 30-day
 * window), which is a handful of `<path>` elements with computed
 * coordinates; a charting dependency for this is real bundle weight for
 * something the data shape never needs.
 *
 * Promoted to a Client Component (its Sprint 3 version was a plain function)
 * only for the hover tooltip and the draw-in animation — the SVG geometry
 * itself is still computed once from props, not re-derived per frame.
 */
export function LeadsOverTimeChart({ data }: { data: { date: string; count: number }[] }) {
  const gradientId = useId();
  const [hover, setHover] = useState<number | null>(null);
  const prefersReducedMotion = useReducedMotion();

  if (data.length === 0) return null;

  const max = Math.max(1, ...data.map((d) => d.count));
  const width = 100;
  const height = 40;

  const points = data.map((d, i) => ({
    x: (i / (data.length - 1)) * width,
    y: height - (d.count / max) * (height - 4) - 2,
    ...d,
  }));

  const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(' ');
  const areaPath = `${linePath} L${width},${height} L0,${height} Z`;

  const dateFormatter = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' });
  const first = data[0]!;
  const last = data[data.length - 1]!;
  const hovered = hover !== null ? points[hover] : null;

  return (
    <div className="relative">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        preserveAspectRatio="none"
        className="h-40 w-full overflow-visible"
        onMouseLeave={() => setHover(null)}
      >
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#fe7743" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#fe7743" stopOpacity="0" />
          </linearGradient>
        </defs>

        <motion.path
          d={areaPath}
          fill={`url(#${gradientId})`}
          stroke="none"
          initial={prefersReducedMotion ? undefined : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        />
        <motion.path
          d={linePath}
          fill="none"
          stroke="#fe7743"
          strokeWidth="1.25"
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
          initial={prefersReducedMotion ? undefined : { pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
        />

        {/* Invisible, generously-sized hit targets — the visible points stay tiny. */}
        {points.map((p, i) => (
          <rect
            key={p.date}
            x={p.x - width / points.length / 2}
            y={0}
            width={width / points.length}
            height={height}
            fill="transparent"
            onMouseEnter={() => setHover(i)}
          />
        ))}

        {hovered && (
          <>
            <line x1={hovered.x} y1={0} x2={hovered.x} y2={height} stroke="rgba(255,255,255,0.14)" strokeWidth="0.4" />
            <circle cx={hovered.x} cy={hovered.y} r="1.6" fill="#fe7743" stroke="#0b0f19" strokeWidth="0.6" />
          </>
        )}
      </svg>

      {hovered && (
        <div
          className="pointer-events-none absolute -translate-x-1/2 -translate-y-full rounded-lg border border-line-2 bg-ink-3 px-2.5 py-1.5 text-[0.75rem] shadow-[0_12px_32px_-12px_rgba(0,0,0,0.8)]"
          style={{ left: `${hovered.x}%`, top: `${(hovered.y / height) * 100}%`, marginTop: '-0.5rem' }}
        >
          <p className="font-medium text-bone tnum">{hovered.count} lead{hovered.count === 1 ? '' : 's'}</p>
          <p className="text-muted-2">{dateFormatter.format(new Date(hovered.date))}</p>
        </div>
      )}

      <div className="mt-2 flex justify-between text-[0.6875rem] text-muted-2">
        <span>{dateFormatter.format(new Date(first.date))}</span>
        <span>{dateFormatter.format(new Date(last.date))}</span>
      </div>
    </div>
  );
}
