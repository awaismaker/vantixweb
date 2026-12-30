'use client';

import { useEffect, useState } from 'react';
import { animate, useReducedMotion } from 'framer-motion';

/**
 * Counts up from 0 to `value` once, on mount or whenever `value` changes.
 *
 * Reduced motion renders the final value immediately rather than a
 * zero-duration animation — the distinction matters because a "0-duration
 * animation" still schedules a frame and a state update, which is exactly the
 * kind of motion `prefers-reduced-motion` asks to not receive.
 *
 * Scoped to the handful of KPI cards on the dashboard: each instance owns one
 * small piece of local state, so a page with eight of these mounts eight
 * independent, cheap animations rather than one shared ticker — simpler, and
 * plenty fast at this scale.
 */
export function AnimatedNumber({
  value,
  format,
  duration = 1.1,
  className,
}: {
  value: number;
  format?: (n: number) => string;
  duration?: number;
  className?: string;
}) {
  const prefersReducedMotion = useReducedMotion();
  const formatFn = format ?? ((n: number) => Math.round(n).toLocaleString('en-US'));
  const [display, setDisplay] = useState(prefersReducedMotion ? value : 0);

  useEffect(() => {
    if (prefersReducedMotion) {
      setDisplay(value);
      return;
    }
    const controls = animate(0, value, {
      duration,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (latest) => setDisplay(latest),
    });
    return () => controls.stop();
  }, [value, duration, prefersReducedMotion]);

  return <span className={className}>{formatFn(display)}</span>;
}
