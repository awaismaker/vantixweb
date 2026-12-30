'use client';

import { motion } from 'framer-motion';
import { staggerContainer } from '@/components/admin/ui/motion';

/**
 * A thin client boundary whose only job is owning the stagger variant.
 *
 * The dashboard page that renders this is a Server Component (it awaits
 * three service calls), so it cannot itself hold `variants`/`initial`/
 * `animate` props — those need a Client Component. The `StatCard` children
 * passed in are already Client Components with their own `fadeInUp`
 * variant; Framer Motion's stagger propagates through React context to
 * whatever ends up in this tree, regardless of which file rendered the JSX.
 */
export function KpiGrid({ children }: { children: React.ReactNode }) {
  return (
    <motion.div
      initial="hidden"
      animate="show"
      variants={staggerContainer}
      className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
    >
      {children}
    </motion.div>
  );
}
