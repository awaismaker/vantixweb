'use client';

import { motion, useReducedMotion } from 'framer-motion';
import { classifyNoiseLevel } from '@/lib/voice/audio';
import { cn } from '@/lib/utils';

const LEVEL_COLOR: Record<ReturnType<typeof classifyNoiseLevel>, string> = {
  silent: 'bg-muted-2',
  quiet: 'bg-accent/50',
  normal: 'bg-accent',
  loud: 'bg-amber-400',
};

/**
 * A compact horizontal level meter - distinct from AudioVisualizer's wave:
 * this is a single fill bar, meant for a small "your mic is picking this
 * up" confirmation next to the microphone control, not the centrepiece
 * animation.
 */
export function VolumeMeter({ level, className }: { level: number; className?: string }) {
  const prefersReducedMotion = useReducedMotion();
  const clamped = Math.max(0, Math.min(1, level));
  const noise = classifyNoiseLevel(clamped);

  return (
    <div
      className={cn('h-1 w-full overflow-hidden rounded-full bg-white/[0.06]', className)}
      role="meter"
      aria-label="Microphone input level"
      aria-valuenow={Math.round(clamped * 100)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <motion.div
        className={cn('h-full rounded-full', LEVEL_COLOR[noise])}
        animate={{ width: `${clamped * 100}%` }}
        transition={{ duration: prefersReducedMotion ? 0 : 0.1, ease: 'linear' }}
      />
    </div>
  );
}
