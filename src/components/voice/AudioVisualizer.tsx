'use client';

import { useMemo } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { cn } from '@/lib/utils';

// Fixed per-bar amplitude multipliers (5 bars) so the idle animation reads as a
// wave rather than every bar moving in lockstep - not random, so it is
// identical on server and client and produces no hydration mismatch.
const BAR_WEIGHTS = [0.5, 0.85, 1, 0.85, 0.5];

/**
 * The bar-wave animation - "audio waves" in the sprint brief, kept as one
 * component rather than a second file duplicating AudioVisualizer: both
 * names describe the same idea (a live waveform), and a project with two
 * components that render the same thing under different names is exactly
 * the duplication src/server/README.md's "one rule that matters" warns
 * against for services.
 *
 * `active` (a live call) drives a gentle idle wave; `volume` (0-1, only
 * meaningful while listening) scales it up in real time.
 */
export function AudioVisualizer({ active, volume = 0, className }: { active: boolean; volume?: number; className?: string }) {
  const prefersReducedMotion = useReducedMotion();
  const bars = useMemo(() => BAR_WEIGHTS, []);

  return (
    <div className={cn('flex h-8 items-center justify-center gap-1', className)} aria-hidden>
      {bars.map((weight, i) => {
        const baseHeight = 6 + weight * 10;
        const liveHeight = baseHeight + Math.min(volume, 1) * weight * 22;

        if (prefersReducedMotion) {
          return (
            <span
              key={i}
              className="w-1 rounded-full bg-accent/70"
              style={{ height: active ? liveHeight : baseHeight }}
            />
          );
        }

        return (
          <motion.span
            key={i}
            className="w-1 rounded-full bg-accent/70"
            animate={
              active
                ? { height: [baseHeight, liveHeight, baseHeight * 0.8, liveHeight * 0.9, baseHeight] }
                : { height: baseHeight }
            }
            transition={
              active
                ? { duration: 1.1 - weight * 0.2, repeat: Infinity, ease: 'easeInOut' }
                : { duration: 0.3 }
            }
          />
        );
      })}
    </div>
  );
}
