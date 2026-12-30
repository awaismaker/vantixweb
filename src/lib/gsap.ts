'use client';

import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

/**
 * Registers plugins exactly once. Importing this module from any client
 * component is enough — never call gsap.registerPlugin inline.
 */
let registered = false;

if (typeof window !== 'undefined' && !registered) {
  gsap.registerPlugin(ScrollTrigger);
  gsap.defaults({ ease: 'power3.out', duration: 0.9 });
  ScrollTrigger.config({ ignoreMobileResize: true });
  registered = true;
}

export { gsap, ScrollTrigger };

/** True when the visitor has asked the OS to minimise animation. */
export function prefersReducedMotion() {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Standard breakpoint conditions for `gsap.matchMedia()`. Cinematic, pinned
 * timelines run on `isDesktop` only; smaller screens get calm fades instead.
 */
export const mm = {
  isDesktop: '(min-width: 1024px) and (prefers-reduced-motion: no-preference)',
  isMobile: '(max-width: 1023px) and (prefers-reduced-motion: no-preference)',
  reduced: '(prefers-reduced-motion: reduce)',
} as const;
