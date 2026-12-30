'use client';

import { motion, useReducedMotion } from 'framer-motion';
import { fadeInUp } from './motion';
import { cn } from '@/lib/utils';

/**
 * A thin client boundary for giving a Server Component's static header block
 * a one-time entrance, without turning the whole page into a Client
 * Component. Used sparingly — see KpiGrid for the equivalent pattern applied
 * to a staggered grid rather than a single block.
 */
export function FadeIn({ children, className }: { children: React.ReactNode; className?: string }) {
  const prefersReducedMotion = useReducedMotion();
  return (
    <motion.div
      initial={prefersReducedMotion ? undefined : 'hidden'}
      animate="show"
      variants={fadeInUp}
      className={cn(className)}
    >
      {children}
    </motion.div>
  );
}
