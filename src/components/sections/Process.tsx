'use client';

import { useRef } from 'react';
import { processSteps } from '@/data/process';
import { gsap, mm } from '@/lib/gsap';
import { cn, pad } from '@/lib/utils';
import { useIsomorphicLayoutEffect } from '@/hooks/useIsomorphicLayoutEffect';
import { Container } from '@/components/ui/Container';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { Reveal } from '@/components/ui/Reveal';

/**
 * SECTION 6 — Our Process. A single drawn line and five quiet steps. The only
 * animation is the line filling in as the section passes; everything else is
 * the standard fade.
 */
export function Process() {
  const sectionRef = useRef<HTMLElement>(null);
  const lineRef = useRef<HTMLSpanElement>(null);

  useIsomorphicLayoutEffect(() => {
    const media = gsap.matchMedia();

    /**
     * One scrubbed timeline draws the line and lights each step as the line
     * reaches it, so the section reads as a sequence being walked rather than
     * five blocks appearing.
     *
     * Only the numbered badge changes state. Dimming the copy would tell the
     * story more loudly but leave text below contrast minimums for anyone who
     * stops mid-scroll, which is not a trade worth making.
     */
    const draw = () => {
      const line = lineRef.current;
      const section = sectionRef.current;
      if (!line || !section) return;

      const badges = gsap.utils.toArray<HTMLElement>(section.querySelectorAll('[data-step-badge]'));

      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          trigger: section,
          start: 'top 72%',
          end: 'bottom 78%',
          scrub: 0.6,
          invalidateOnRefresh: true,
        },
      });

      tl.fromTo(line, { scaleX: 0, scaleY: 0 }, { scaleX: 1, scaleY: 1, duration: badges.length }, 0);

      gsap.set(badges, { borderColor: 'rgba(255,255,255,0.08)', color: '#6b7688' });

      badges.forEach((badge, i) => {
        tl.to(
          badge,
          {
            borderColor: 'rgba(254,119,67,0.55)',
            color: '#fe7743',
            boxShadow:
              '0 0 0 6px #0e1320, 0 0 22px -4px rgba(254,119,67,0.7), inset 0 0 0 1px rgba(254,119,67,0.18)',
            duration: 0.32,
            ease: 'power2.out',
          },
          // Offset by 0.55 so a badge lights just after the line arrives at it.
          Math.max(0, i - 0.45),
        );
      });

      return () => {
        tl.scrollTrigger?.kill();
        tl.kill();
        gsap.set(badges, { clearProps: 'borderColor,color,boxShadow' });
      };
    };

    media.add(mm.isDesktop, draw);
    media.add(mm.isMobile, draw);

    return () => media.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      id="process"
      aria-labelledby="process-heading"
      className="relative border-y border-line bg-ink-2/30 py-28 lg:py-40"
    >
      <Container>
        <SectionHeader
          index="04"
          eyebrow="How we work"
          title={<span id="process-heading">Five steps. No surprises.</span>}
          description="You always know what is happening, what is next, and what we need from you. Most projects run four to six weeks from first call to launch."
        />

        <div className="relative mt-20 lg:mt-28">
          {/* The line: horizontal on desktop, vertical on mobile */}
          <span
            aria-hidden
            className="absolute left-[1.375rem] top-2 -z-0 h-[calc(100%-4rem)] w-px bg-line lg:left-0 lg:top-[1.375rem] lg:h-px lg:w-full"
          />
          <span
            ref={lineRef}
            aria-hidden
            className="absolute left-[1.375rem] top-2 z-0 h-[calc(100%-4rem)] w-px origin-top scale-y-0 bg-gradient-to-b from-accent to-accent/25 lg:left-0 lg:top-[1.375rem] lg:h-px lg:w-full lg:origin-left lg:scale-y-100 lg:scale-x-0 lg:bg-gradient-to-r"
          />

          <ol className="relative grid gap-12 lg:grid-cols-5 lg:gap-0">
            {processSteps.map((step, i) => (
              <Reveal
                as="li"
                key={step.step}
                delay={i * 0.08}
                className={cn(
                  'relative pl-16 lg:pl-0',
                  // Hairline column separators tie the five steps into one ruled
                  // table instead of five detached blocks.
                  i > 0 && 'lg:border-l lg:border-line lg:pl-7',
                  i < processSteps.length - 1 && 'lg:pr-7',
                )}
              >
                {/* Node sits on the drawn line, with a dark halo so the line
                    appears to pass behind it. */}
                <span
                  data-step-badge
                  className="absolute left-0 top-0 grid size-11 place-items-center rounded-full border border-line bg-ink font-mono text-[0.6875rem] tracking-[0.14em] text-accent shadow-[0_0_0_6px_#0e1320] tnum lg:relative lg:mb-9"
                >
                  {pad(step.step)}
                </span>

                <div>
                  <span className="text-[0.625rem] uppercase tracking-[0.22em] text-muted-2">
                    {step.duration}
                  </span>
                  <h3 className="mt-3 font-display text-[1.1875rem] font-semibold leading-[1.2] tracking-[-0.03em] text-bone">
                    {step.title}
                  </h3>
                  <p className="mt-3 text-[0.9375rem] leading-[1.6] text-muted">{step.summary}</p>
                  <ul className="mt-6 space-y-2.5 border-t border-line pt-5">
                    {step.points.map((point) => (
                      <li key={point} className="flex items-start gap-2.5 text-[0.8125rem] leading-snug text-muted-2">
                        <span aria-hidden className="mt-[0.4rem] size-1 shrink-0 rounded-full bg-accent/70" />
                        {point}
                      </li>
                    ))}
                  </ul>
                </div>
              </Reveal>
            ))}
          </ol>
        </div>
      </Container>
    </section>
  );
}
