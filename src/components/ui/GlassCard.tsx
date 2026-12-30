'use client';

import { useCallback, useRef } from 'react';
import { cn } from '@/lib/utils';

type GlassCardProps = React.ComponentPropsWithoutRef<'div'> & {
  /** Adds a cursor-tracking highlight. Disabled automatically on touch. */
  spotlight?: boolean;
  glow?: boolean;
  /** Warmer, more present surface for cards that should lead a section. */
  emphasis?: boolean;
};

/**
 * The one card surface used across the whole site.
 *
 * Four stacked layers give it material depth rather than a flat tint:
 *   1. a directional base gradient (light falls from the top-left),
 *   2. a bright 1px inner top edge, so it reads as a panel catching light,
 *   3. a four-part outer shadow (contact + mid + ambient) from --shadow-card,
 *   4. cursor-tracked warm light, inside and just outside the border.
 */
export function GlassCard({
  spotlight = true,
  glow = true,
  emphasis = false,
  className,
  children,
  ...props
}: GlassCardProps) {
  const ref = useRef<HTMLDivElement>(null);
  const frame = useRef<number | null>(null);

  const onMove = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (!spotlight || !ref.current) return;
      const el = ref.current;
      const { clientX, clientY } = e;
      if (frame.current !== null) return;
      frame.current = requestAnimationFrame(() => {
        frame.current = null;
        const rect = el.getBoundingClientRect();
        el.style.setProperty('--mx', `${clientX - rect.left}px`);
        el.style.setProperty('--my', `${clientY - rect.top}px`);
      });
    },
    [spotlight],
  );

  return (
    <div
      ref={ref}
      onMouseMove={onMove}
      className={cn(
        'group/card relative isolate overflow-hidden rounded-[1.625rem] border border-line',
        emphasis
          ? 'bg-[linear-gradient(158deg,rgba(255,255,255,0.075)_0%,rgba(255,255,255,0.026)_38%,rgba(255,255,255,0.008)_100%)]'
          : 'bg-[linear-gradient(158deg,rgba(255,255,255,0.055)_0%,rgba(255,255,255,0.016)_42%,rgba(255,255,255,0.005)_100%)]',
        'shadow-card backdrop-blur-xl',
        'transition-[border-color,transform,box-shadow] duration-[700ms] ease-[cubic-bezier(0.16,1,0.3,1)]',
        'hover:-translate-y-1 hover:border-line-2 hover:shadow-card-hover',
        className,
      )}
      {...props}
    >
      {/* Top edge highlight — brightens on hover so the card feels lifted
          toward the light rather than just moved. */}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-x-6 top-0 z-20 h-px bg-[linear-gradient(to_right,transparent,rgba(255,255,255,0.28),transparent)] opacity-70 transition-opacity duration-700 group-hover/card:opacity-100"
      />

      {spotlight && (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-10 opacity-0 transition-opacity duration-500 group-hover/card:opacity-100"
          style={{
            background:
              'radial-gradient(460px circle at var(--mx, 50%) var(--my, 0px), rgba(254,119,67,0.16), transparent 62%)',
          }}
        />
      )}
      {glow && (
        <div
          aria-hidden
          className="pointer-events-none absolute -inset-px -z-10 rounded-[1.625rem] opacity-0 transition-opacity duration-700 group-hover/card:opacity-100"
          style={{
            background:
              'radial-gradient(300px circle at var(--mx, 50%) var(--my, 0px), rgba(254,119,67,0.38), transparent 60%)',
            filter: 'blur(24px)',
          }}
        />
      )}
      {children}
    </div>
  );
}
