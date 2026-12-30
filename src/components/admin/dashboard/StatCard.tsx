import type { LucideIcon } from 'lucide-react';
import { StatCardShell } from './StatCardShell';

/**
 * A KPI card. Deliberately a Server Component — see StatCardShell's doc
 * comment for why the icon is rendered here rather than forwarded as a
 * component reference.
 *
 * `value` accepts a number (animated with a count-up) or a pre-formatted
 * string (currency, "—") which renders as-is. `trend` and `delta` are
 * optional with no fallback or synthetic data: a sparkline invented for a
 * metric with no real history would be exactly the kind of fabricated
 * figure this project's own launch checklist warns against for
 * testimonials and case studies. A card with nothing genuine to show
 * simply doesn't render one.
 */
export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  accent = false,
  trend,
  delta,
}: {
  label: string;
  value: number | string;
  hint?: string;
  icon: LucideIcon;
  accent?: boolean;
  /** A real historical series for the sparkline — omit if none exists for this metric. */
  trend?: number[];
  /** A real, already-computed change indicator — never inferred or estimated here. */
  delta?: { value: number; positive: boolean };
}) {
  return (
    <StatCardShell
      label={label}
      value={value}
      hint={hint}
      accent={accent}
      trend={trend}
      delta={delta}
      icon={<Icon aria-hidden className="size-4" />}
    />
  );
}
