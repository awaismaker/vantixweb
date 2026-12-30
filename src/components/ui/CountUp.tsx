'use client';

import { useRef } from 'react';
import { gsap, prefersReducedMotion } from '@/lib/gsap';
import { counterStart, formatFigure, parseFigure } from '@/lib/motion';
import { useIsomorphicLayoutEffect } from '@/hooks/useIsomorphicLayoutEffect';
import { cn } from '@/lib/utils';

/**
 * Counts a display figure up, once, when it first enters the viewport.
 *
 * Used only where the number *is* the argument — case-study results and
 * package prices. Counting decorative numbers is the fastest way to make a
 * site feel like a template.
 *
 * Three things keep it honest:
 *  · The final value is rendered server-side, so it is correct with no JS,
 *    correct for search engines, and correct under reduced motion.
 *  · Non-numeric figures ("Zero", "99 / 100", "WCAG 2.2 AA") are detected and
 *    left completely alone.
 *  · The counter starts at a value with the same digit count as the target, so
 *    with tabular numerals the width never changes — no layout shift.
 */
export function CountUp({
  value,
  className,
  duration = 1.6,
}: {
  value: string;
  className?: string;
  duration?: number;
}) {
  const ref = useRef<HTMLSpanElement>(null);

  useIsomorphicLayoutEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return;

    const figure = parseFigure(value);
    if (!figure) return;

    const { prefix, suffix, decimals, grouped } = figure;
    const from = counterStart(figure.value);
    const counter = { n: from };
    const render = () =>
      (el.textContent = `${prefix}${formatFigure(counter.n, { decimals, grouped })}${suffix}`);

    // Paint the start value before the browser's first paint, so the number
    // never flashes from final → start → final.
    render();

    const ctx = gsap.context(() => {
      gsap.to(counter, {
        n: figure.value,
        duration,
        ease: 'power2.out',
        onUpdate: render,
        onComplete: () => {
          el.textContent = value;
        },
        scrollTrigger: { trigger: el, start: 'top 88%', once: true },
      });
    }, el);

    return () => {
      ctx.revert();
      el.textContent = value;
    };
  }, [value, duration]);

  return (
    <span ref={ref} className={cn('tnum', className)}>
      {value}
    </span>
  );
}
