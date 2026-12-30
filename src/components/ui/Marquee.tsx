'use client';

import { useRef } from 'react';
import { gsap, ScrollTrigger, prefersReducedMotion } from '@/lib/gsap';
import { useIsomorphicLayoutEffect } from '@/hooks/useIsomorphicLayoutEffect';
import { cn } from '@/lib/utils';

/**
 * Infinite horizontal strip, driven by GSAP so it can respond to the reader.
 *
 * The children are rendered twice and the track is translated exactly -50%, so
 * the loop is seamless.
 *
 * The detail worth having: scroll velocity feeds the tween's timeScale, so the
 * strip surges slightly when you scroll fast and settles back to its resting
 * pace when you stop. It costs one tween and no layout, and it is the
 * difference between a logo strip that is playing a CSS animation and one that
 * feels connected to the page.
 *
 * Under reduced motion no tween is created and the strip renders static.
 */
export function Marquee({
  children,
  className,
  speed = 44,
  reverse = false,
}: {
  children: React.ReactNode;
  className?: string;
  /** Seconds for one full pass at rest. */
  speed?: number;
  reverse?: boolean;
}) {
  const trackRef = useRef<HTMLDivElement>(null);

  useIsomorphicLayoutEffect(() => {
    const track = trackRef.current;
    if (!track || prefersReducedMotion()) return;

    let loop: gsap.core.Tween | null = null;
    let trigger: ScrollTrigger | null = null;
    const pause = () => loop?.pause();
    const play = () => loop?.play();

    const ctx = gsap.context(() => {
      loop = gsap.fromTo(
        track,
        { xPercent: reverse ? -50 : 0 },
        { xPercent: reverse ? 0 : -50, duration: speed, ease: 'none', repeat: -1 },
      );

      // Speed is eased through a proxy driven by a single reusable quickTo, so
      // a fast scroll does not allocate a tween per scroll event. As Lenis
      // decelerates, velocity decays to zero and the strip settles back to its
      // resting pace on its own — no separate "settle" animation needed.
      const rate = { value: 1 };
      const setRate = gsap.quickTo(rate, 'value', {
        duration: 0.7,
        ease: 'power2.out',
        onUpdate: () => loop?.timeScale(rate.value),
      });

      trigger = ScrollTrigger.create({
        trigger: track,
        start: 'top bottom',
        end: 'bottom top',
        onUpdate: (self) => {
          setRate(1 + gsap.utils.clamp(0, 2.6, Math.abs(self.getVelocity()) / 900));
        },
      });

      track.addEventListener('mouseenter', pause);
      track.addEventListener('mouseleave', play);
    }, track);

    return () => {
      trigger?.kill();
      track.removeEventListener('mouseenter', pause);
      track.removeEventListener('mouseleave', play);
      ctx.revert();
    };
  }, [speed, reverse]);

  return (
    <div
      className={cn(
        'relative flex overflow-hidden',
        '[mask-image:linear-gradient(to_right,transparent,black_9%,black_91%,transparent)]',
        className,
      )}
    >
      <div ref={trackRef} className="flex w-max shrink-0 items-center will-change-transform">
        {children}
        <span aria-hidden className="contents">
          {children}
        </span>
      </div>
    </div>
  );
}
