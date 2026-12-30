'use client';

import { useRef } from 'react';
import { testimonials } from '@/data/testimonials';
import { gsap, prefersReducedMotion } from '@/lib/gsap';
import { useIsomorphicLayoutEffect } from '@/hooks/useIsomorphicLayoutEffect';
import { Container } from '@/components/ui/Container';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { Marquee } from '@/components/ui/Marquee';

/**
 * SECTION 8 — Testimonials. An auto-scrolling strip that pauses on hover and
 * stops entirely under reduced motion.
 *
 * See src/data/testimonials.ts — the quotes there are placeholders and must be
 * replaced with real, permissioned client feedback before launch.
 */
function initials(name: string) {
  return name
    .split(' ')
    .filter((part) => !part.endsWith('.'))
    .slice(0, 2)
    .map((part) => part[0])
    .join('');
}

export function Testimonials() {
  const stripRef = useRef<HTMLDivElement>(null);

  /**
   * The strip is uncovered by a clip-path wipe rather than a fade-up.
   *
   * A fade-up here would fight the marquee — the cards are already moving
   * horizontally, so adding vertical travel reads as two unrelated animations
   * on one element. A wipe in the same axis as the scroll motion lets the
   * strip appear to already be running as it is revealed.
   */
  useIsomorphicLayoutEffect(() => {
    const strip = stripRef.current;
    if (!strip || prefersReducedMotion()) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        strip,
        { clipPath: 'inset(0% 100% 0% 0%)' },
        {
          clipPath: 'inset(0% 0% 0% 0%)',
          duration: 1.5,
          ease: 'power3.inOut',
          scrollTrigger: { trigger: strip, start: 'top 86%', once: true },
          onComplete: () => gsap.set(strip, { clearProps: 'clipPath' }),
        },
      );
    }, strip);

    return () => ctx.revert();
  }, []);

  return (
    <section aria-labelledby="testimonials-heading" className="relative overflow-hidden py-28 lg:py-40">
      <Container>
        <SectionHeader
          index="05"
          eyebrow="Client feedback"
          title={<span id="testimonials-heading">The part we are actually judged on.</span>}
          align="center"
        />
      </Container>

      <div ref={stripRef} className="mt-16 lg:mt-20">
        <Marquee speed={62}>
          {testimonials.map((t) => (
            <figure
              key={t.name}
              className="edge-light mx-3.5 flex w-[22rem] shrink-0 flex-col rounded-[1.625rem] border border-line bg-[linear-gradient(158deg,rgba(255,255,255,0.055),rgba(255,255,255,0.012))] p-8 shadow-card backdrop-blur-xl transition-[border-color,transform] duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-1 hover:border-line-2 sm:w-[27rem] sm:p-9"
            >
              {/* Oversized editorial quote mark, set low in the stack so it
                  reads as texture rather than an icon. */}
              <span
                aria-hidden
                className="pointer-events-none absolute right-7 top-3 font-editorial text-[6rem] leading-none text-white/[0.045]"
              >
                &rdquo;
              </span>

              <blockquote className="relative flex-1 text-[1.0625rem] leading-[1.7] text-bone/90 sm:text-[1.125rem]">
                {t.quote}
              </blockquote>

              <figcaption className="relative mt-8 flex items-center gap-4 border-t border-line pt-6">
                <span
                  aria-hidden
                  className="grid size-11 shrink-0 place-items-center rounded-full border border-accent/25 bg-accent/[0.1] font-display text-[0.8125rem] font-semibold tracking-[0.02em] text-accent"
                >
                  {initials(t.name)}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[0.9375rem] font-medium tracking-[-0.01em] text-bone">
                    {t.name}
                  </span>
                  <span className="mt-0.5 block truncate text-[0.8125rem] text-muted">
                    {t.role}, {t.company}
                  </span>
                </span>

                {/* Attaching the measured outcome to the quote turns an opinion
                    into evidence — the single cheapest credibility gain
                    available on a testimonial card. */}
                {t.result && (
                  <span className="shrink-0 rounded-full border border-accent/25 bg-accent/[0.09] px-2.5 py-1 text-[0.6875rem] font-medium text-accent tnum">
                    {t.result}
                  </span>
                )}
              </figcaption>
            </figure>
          ))}
        </Marquee>
      </div>
    </section>
  );
}
