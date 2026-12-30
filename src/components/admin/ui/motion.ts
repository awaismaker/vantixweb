import type { Transition, Variants } from 'framer-motion';

/**
 * Shared motion language for the admin dashboard.
 *
 * A handful of variants, reused everywhere, rather than every card inventing
 * its own timing — that's what makes a dozen different components feel like
 * one system instead of a template gallery. `prefers-reduced-motion` is
 * handled at the call site with framer-motion's own `useReducedMotion()`
 * (see e.g. src/components/layout/Navbar.tsx for the existing pattern this
 * follows) rather than baked into these variants, since a reduced-motion
 * caller usually wants to skip the transition variant entirely rather than
 * run a zero-duration version of it.
 */

export const EASE_OUT_EXPO: Transition['ease'] = [0.16, 1, 0.3, 1];

export const fadeInUp: Variants = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: EASE_OUT_EXPO } },
};

export const fadeIn: Variants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { duration: 0.4, ease: EASE_OUT_EXPO } },
};

export const scaleIn: Variants = {
  hidden: { opacity: 0, scale: 0.96 },
  show: { opacity: 1, scale: 1, transition: { duration: 0.45, ease: EASE_OUT_EXPO } },
};

/** Applied to a parent; children using `fadeInUp`/`scaleIn` stagger automatically. */
export const staggerContainer: Variants = {
  hidden: {},
  show: {
    transition: { staggerChildren: 0.06, delayChildren: 0.04 },
  },
};

export const slideInRight: Variants = {
  hidden: { opacity: 0, x: 16 },
  show: { opacity: 1, x: 0, transition: { duration: 0.45, ease: EASE_OUT_EXPO } },
};

/** Flat variants for callers that don't need a stagger parent. */
export const instant: Variants = {
  hidden: {},
  show: {},
};
