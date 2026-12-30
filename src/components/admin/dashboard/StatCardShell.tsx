'use client';

import { motion, useReducedMotion } from 'framer-motion';
import { TrendingUp, TrendingDown } from 'lucide-react';
import { AnimatedNumber } from '@/components/admin/ui/AnimatedNumber';
import { Sparkline } from '@/components/admin/ui/Sparkline';
import { fadeInUp } from '@/components/admin/ui/motion';
import { cn } from '@/lib/utils';

/**
 * The animated half of a KPI card.
 *
 * Split out of StatCard.tsx because a Server Component (the dashboard page)
 * cannot pass a component *reference* — a Lucide icon like `Inbox` — as a
 * prop across the Client Component boundary; only serialisable values and
 * already-rendered React elements cross that line. StatCard stays a Server
 * Component and renders the icon itself (`<Icon />`), then hands the
 * resulting element down here as `icon: ReactNode` — a rendered element is
 * fine to pass, the component function it came from is not.
 */
export function StatCardShell({
  label,
  value,
  hint,
  icon,
  accent = false,
  trend,
  delta,
}: {
  label: string;
  value: number | string;
  hint?: string;
  icon: React.ReactNode;
  accent?: boolean;
  trend?: number[];
  delta?: { value: number; positive: boolean };
}) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <motion.div
      variants={fadeInUp}
      whileHover={prefersReducedMotion ? undefined : { y: -2 }}
      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
      className={cn(
        'group relative overflow-hidden rounded-2xl border border-line bg-[linear-gradient(160deg,rgba(255,255,255,0.045),rgba(255,255,255,0.012))] p-5',
        'shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)] transition-shadow duration-300',
        'hover:border-line-2 hover:shadow-glow-soft',
      )}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute -right-8 -top-8 size-32 rounded-full bg-accent/[0.08] opacity-0 blur-2xl transition-opacity duration-500 group-hover:opacity-100"
      />

      <div className="relative flex items-center justify-between">
        <span className="text-[0.6875rem] font-medium uppercase tracking-[0.14em] text-muted-2">{label}</span>
        <span
          className={cn(
            'grid size-9 place-items-center rounded-xl border transition-colors duration-300',
            accent
              ? 'border-accent/25 bg-accent/[0.1] text-accent'
              : 'border-line bg-white/[0.03] text-muted group-hover:border-line-2 group-hover:text-bone',
          )}
        >
          {icon}
        </span>
      </div>

      <p className="relative mt-4 font-display text-[1.875rem] font-semibold leading-none tracking-[-0.02em] text-bone tnum">
        {typeof value === 'number' ? <AnimatedNumber value={value} /> : value}
      </p>

      <div className="relative mt-2 flex items-center gap-2">
        {hint && <p className="flex-1 truncate text-[0.75rem] text-muted-2">{hint}</p>}
        {delta && (
          <span
            className={cn(
              'inline-flex shrink-0 items-center gap-1 text-[0.75rem] font-medium tnum',
              delta.positive ? 'text-emerald-400' : 'text-muted-2',
            )}
          >
            {delta.positive ? <TrendingUp className="size-3" /> : <TrendingDown className="size-3" />}
            {delta.value > 0 ? '+' : ''}
            {delta.value}
          </span>
        )}
      </div>

      {trend && trend.length > 1 && (
        <div className="relative mt-3 h-8">
          <Sparkline data={trend} className="h-full w-full" positive={accent} />
        </div>
      )}
    </motion.div>
  );
}
