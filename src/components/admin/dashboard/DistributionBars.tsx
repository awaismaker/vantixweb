'use client';

import { motion, useReducedMotion } from 'framer-motion';
import { EmptyState } from '@/components/admin/ui/EmptyState';
import { PieChart } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * Horizontal proportional bars — used for both the status distribution and
 * the source breakdown, so the two "which category has the most" views share
 * one visual language instead of each dashboard section inventing its own.
 */
export function DistributionBars({
  items,
  colorClassName = 'bg-accent',
}: {
  items: { label: string; count: number }[];
  colorClassName?: string;
}) {
  const prefersReducedMotion = useReducedMotion();
  const total = items.reduce((sum, i) => sum + i.count, 0);

  if (total === 0) {
    return <EmptyState icon={PieChart} title="No data yet" description="This fills in as leads start moving through the pipeline." compact />;
  }

  return (
    <ul className="space-y-3.5">
      {items.map((item, i) => {
        const pct = Math.round((item.count / total) * 100);
        return (
          <li key={item.label}>
            <div className="flex items-center justify-between text-[0.8125rem]">
              <span className="text-bone/90">{item.label}</span>
              <span className="text-muted-2 tnum">
                {item.count} · {pct}%
              </span>
            </div>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/[0.05]">
              <motion.div
                className={cn('h-full rounded-full', colorClassName)}
                initial={prefersReducedMotion ? { width: `${pct}%` } : { width: 0 }}
                animate={{ width: `${pct}%` }}
                transition={{ duration: 0.7, delay: i * 0.05, ease: [0.16, 1, 0.3, 1] }}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
