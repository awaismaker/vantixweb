import { cn } from '@/lib/utils';

/* ==========================================================================
   A small library of product-surface panels.

   These exist so the page can show *product* rather than describe it. They are
   rendered entirely in CSS and inline SVG — no raster assets, no network
   requests, no layout shift, and they stay crisp at any scale or DPI.

   Every panel is decorative in the accessibility tree (`aria-hidden`); the
   claims they illustrate are always stated in real text nearby.
   ========================================================================== */

type PanelProps = React.ComponentPropsWithoutRef<'div'> & {
  /** Far panels sit back with less contrast — cheap, convincing depth of field. */
  depth?: 'near' | 'far';
};

/** Shared glass surface so every panel reads as one material. */
function Panel({ className, children, depth = 'near', ...rest }: PanelProps) {
  return (
    <div
      aria-hidden
      {...rest}
      className={cn(
        'edge-light rounded-2xl border border-line backdrop-blur-xl',
        depth === 'near'
          ? 'bg-[linear-gradient(158deg,rgba(24,30,44,0.92),rgba(14,19,32,0.88))] shadow-[0_1px_0_0_rgba(255,255,255,0.08)_inset,0_24px_60px_-24px_rgba(0,0,0,0.9)]'
          : 'bg-[linear-gradient(158deg,rgba(20,26,38,0.7),rgba(14,19,32,0.62))] opacity-80 shadow-[0_18px_44px_-24px_rgba(0,0,0,0.8)]',
        className,
      )}
    >
      {children}
    </div>
  );
}

/** Upward trend line. Purely a shape — no data is implied by the curve. */
function Sparkline({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 34" preserveAspectRatio="none" className={cn('h-9 w-full', className)}>
      <defs>
        <linearGradient id="spark-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FE7743" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#FE7743" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path
        d="M0 27 L14 24 L28 26 L42 19 L56 21 L70 13 L84 15 L98 8 L120 3"
        fill="none"
        stroke="#FE7743"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
      <path d="M0 27 L14 24 L28 26 L42 19 L56 21 L70 13 L84 15 L98 8 L120 3 V34 H0 Z" fill="url(#spark-fill)" />
    </svg>
  );
}

/** Analytics tile: label, figure, delta, trend. */
export function StatPanel({
  label,
  value,
  delta,
  className,
  ...rest
}: PanelProps & { label: string; value: string; delta: string }) {
  return (
    <Panel {...rest} className={cn('w-[13.5rem] p-4', className)}>
      <div className="flex items-center justify-between">
        <span className="text-[0.625rem] uppercase tracking-[0.18em] text-muted-2">{label}</span>
        <span className="rounded-full bg-accent/12 px-2 py-0.5 text-[0.625rem] font-medium text-accent tnum">
          {delta}
        </span>
      </div>
      <p className="mt-2.5 font-display text-[1.5rem] font-semibold leading-none tracking-[-0.04em] text-bone tnum">
        {value}
      </p>
      <Sparkline className="mt-3" />
    </Panel>
  );
}

/**
 * Core Web Vitals readout. The three metrics and the "good" thresholds are
 * real — this is the standard we actually build to, not invented telemetry.
 */
export function VitalsPanel({ className, ...rest }: PanelProps) {
  const vitals = [
    { key: 'LCP', value: '0.9s' },
    { key: 'INP', value: '42ms' },
    { key: 'CLS', value: '0.00' },
  ];

  return (
    <Panel {...rest} className={cn('w-[15rem] p-4', className)}>
      <div className="flex items-center gap-2">
        <span className="size-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_1px_rgba(52,211,153,0.8)]" />
        <span className="text-[0.625rem] uppercase tracking-[0.18em] text-muted-2">
          Core Web Vitals
        </span>
      </div>
      <dl className="mt-3.5 grid grid-cols-3 gap-2">
        {vitals.map((v) => (
          <div key={v.key} className="rounded-lg border border-line bg-white/[0.025] px-2 py-2 text-center">
            <dt className="text-[0.5625rem] uppercase tracking-[0.12em] text-muted-2">{v.key}</dt>
            <dd className="mt-1 font-display text-[0.8125rem] font-semibold text-emerald-300 tnum">
              {v.value}
            </dd>
          </div>
        ))}
      </dl>
    </Panel>
  );
}

/** Inbound-lead toast — shows the outcome the site is built to produce. */
export function NotificationPanel({ className, ...rest }: PanelProps) {
  return (
    <Panel {...rest} className={cn('w-[15.5rem] p-3.5', className)}>
      <div className="flex items-start gap-3">
        <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-xl border border-accent/25 bg-accent/12">
          <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="#FE7743" strokeWidth="2.2">
            <path d="M20 6 9 17l-5-5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
        <div className="min-w-0">
          <p className="text-[0.75rem] font-medium text-bone">New appointment booked</p>
          <p className="mt-0.5 truncate text-[0.6875rem] text-muted">
            Northwind Dental · 11:00 Tue
          </p>
        </div>
      </div>
    </Panel>
  );
}

/**
 * Lighthouse-style gauge. The number is the standard stated in the packages,
 * so the visual and the copy make the same promise.
 */
export function GaugePanel({
  score = 98,
  label = 'Lighthouse performance',
  className,
  ...rest
}: PanelProps & { score?: number; label?: string }) {
  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const dash = (score / 100) * circumference;

  return (
    <Panel {...rest} className={cn('flex items-center gap-5 p-5', className)}>
      <svg viewBox="0 0 80 80" className="size-[4.5rem] shrink-0 -rotate-90">
        <circle cx="40" cy="40" r={radius} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="6" />
        <circle
          cx="40"
          cy="40"
          r={radius}
          fill="none"
          stroke="#FE7743"
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={`${dash} ${circumference}`}
        />
      </svg>
      <div>
        <p className="font-display text-[1.75rem] font-semibold leading-none tracking-[-0.04em] text-bone tnum">
          {score}
        </p>
        <p className="mt-1.5 text-[0.75rem] leading-snug text-muted">{label}</p>
      </div>
    </Panel>
  );
}

/**
 * Code surface for the development service. Real, readable Next.js — a
 * fake-looking snippet would undermine exactly the claim it is illustrating.
 */
export function CodePanel({ className, ...rest }: PanelProps) {
  const line = 'text-[0.6875rem] leading-[1.7] tracking-[0.01em]';
  return (
    <Panel {...rest} className={cn('overflow-hidden p-0', className)}>
      <div className="flex items-center gap-1.5 border-b border-line px-3.5 py-2">
        <span className="size-[0.3125rem] rounded-full bg-white/16" />
        <span className="size-[0.3125rem] rounded-full bg-white/16" />
        <span className="ml-1.5 font-mono text-[0.625rem] text-muted-2">page.tsx</span>
      </div>
      <pre className={cn('overflow-hidden px-3.5 py-3 font-mono', line)}>
        <code>
          <span className="text-[#7aa2f7]">export default async function</span>
          <span className="text-bone/85"> Page() {'{'}</span>
          {'\n  '}
          <span className="text-[#7aa2f7]">const</span>
          <span className="text-bone/85"> data = </span>
          <span className="text-[#7aa2f7]">await</span>
          <span className="text-[#9ece6a]"> getProject</span>
          <span className="text-bone/85">(slug)</span>
          {'\n  '}
          <span className="text-[#7aa2f7]">return</span>
          <span className="text-bone/85"> {'<'}</span>
          <span className="text-[#FE7743]">CaseStudy</span>
          <span className="text-bone/85"> {'{'}...data{'}'} {'/>'}</span>
          {'\n'}
          <span className="text-bone/85">{'}'}</span>
        </code>
      </pre>
    </Panel>
  );
}

/** Design-system surface: type scale plus palette. */
export function DesignSystemPanel({ className, ...rest }: PanelProps) {
  return (
    <Panel {...rest} className={cn('p-4', className)}>
      <span className="text-[0.625rem] uppercase tracking-[0.18em] text-muted-2">Type scale</span>
      <div className="mt-2.5 space-y-1.5">
        <p className="font-display text-[1.25rem] font-semibold leading-none tracking-[-0.04em] text-bone">
          Display
        </p>
        <p className="font-display text-[0.9375rem] font-medium leading-none tracking-[-0.02em] text-bone/80">
          Heading
        </p>
        <p className="text-[0.75rem] leading-none text-muted">Body copy</p>
      </div>
      <div className="mt-4 flex gap-1.5">
        {['#FE7743', '#0B0F19', '#131A29', '#9AA4B8', '#FFFFFF'].map((c) => (
          <span
            key={c}
            className="size-5 rounded-md ring-1 ring-inset ring-white/10"
            style={{ background: c }}
          />
        ))}
      </div>
    </Panel>
  );
}
