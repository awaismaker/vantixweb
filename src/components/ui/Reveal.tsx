'use client';

import { createElement, useRef } from 'react';
import { gsap, prefersReducedMotion } from '@/lib/gsap';
import { EASE, ENTER_START } from '@/lib/motion';
import { useIsomorphicLayoutEffect } from '@/hooks/useIsomorphicLayoutEffect';
import { cn } from '@/lib/utils';

type Tag = 'div' | 'section' | 'li' | 'span' | 'article' | 'header' | 'p' | 'figure';

type RevealProps = {
  children: React.ReactNode;
  className?: string;
  /** Seconds. Stagger siblings by passing 0.06 * index. */
  delay?: number;
  y?: number;
  /** Opt-in depth cue. Cards use 0.985; text should not scale. */
  scale?: number;
  as?: Tag;
};

/**
 * The calm default entrance, now GSAP-driven.
 *
 * Deliberately restrained: 18px of travel over a long expo deceleration, once,
 * and then the inline styles are cleared so nothing is left holding a
 * compositor layer. `once: true` also lets ScrollTrigger self-destruct after
 * firing, so a page with forty of these ends up with zero live triggers.
 *
 * Scaling is opt-in rather than global — text rendered mid-transform picks up
 * subpixel softness, so only card surfaces use it.
 */
export function Reveal({ children, className, delay = 0, y = 18, scale, as = 'div' }: RevealProps) {
  const ref = useRef<HTMLElement>(null);

  useIsomorphicLayoutEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return;

    const ctx = gsap.context(() => {
      gsap.from(el, {
        opacity: 0,
        y,
        ...(scale ? { scale } : {}),
        duration: 1.1,
        delay,
        ease: EASE.out,
        scrollTrigger: { trigger: el, start: ENTER_START, once: true },
        onComplete: () => gsap.set(el, { clearProps: 'opacity,transform,willChange' }),
      });
    }, el);

    return () => ctx.revert();
  }, [delay, y, scale]);

  return createElement(
    as,
    { ref: ref as React.Ref<never>, className: cn(className) },
    children,
  );
}
