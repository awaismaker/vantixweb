'use client';

import { useRef } from 'react';
import { differentiators } from '@/data/differentiators';
import { gsap, mm } from '@/lib/gsap';
import { pad } from '@/lib/utils';
import { useIsomorphicLayoutEffect } from '@/hooks/useIsomorphicLayoutEffect';
import { Container } from '@/components/ui/Container';
import { Eyebrow } from '@/components/ui/SectionHeader';
import { Reveal } from '@/components/ui/Reveal';
import { AmbientGlow } from '@/components/ui/AmbientGlow';

/**
 * CINEMATIC SECTION 2 — Why Businesses Choose Us.
 *
 * The section pins and each card takes its turn centre stage: it rises into
 * focus, expands to reveal its detail, then recedes as the next one arrives.
 * The ambient light drifts across the frame so the background quietly
 * transforms across the four beats.
 *
 * Below lg (or under reduced motion) the same cards render as a plain,
 * fully-expanded vertical list.
 */
export function WhyUs() {
  const sectionRef = useRef<HTMLElement>(null);
  const pinRef = useRef<HTMLDivElement>(null);
  const stackRef = useRef<HTMLUListElement>(null);
  const glowRef = useRef<HTMLDivElement>(null);
  const railRef = useRef<HTMLSpanElement>(null);

  useIsomorphicLayoutEffect(() => {
    const media = gsap.matchMedia();

    media.add(mm.isDesktop, () => {
      const section = sectionRef.current;
      const pin = pinRef.current;
      const stack = stackRef.current;
      if (!section || !pin || !stack) return;

      const cards = gsap.utils.toArray<HTMLElement>(stack.querySelectorAll('[data-card]'));
      const details = cards.map((c) => c.querySelector<HTMLElement>('[data-expand]'));
      const steps = gsap.utils.toArray<HTMLElement>(section.querySelectorAll('[data-step]'));
      const last = cards.length - 1;

      // Initial state — only the first card is present.
      cards.forEach((card, i) => {
        gsap.set(card, i === 0 ? { opacity: 1, y: 0, scale: 1 } : { opacity: 0, y: 110, scale: 0.9 });
      });
      details.forEach((d, i) => d && gsap.set(d, { height: i === 0 ? 'auto' : 0, opacity: i === 0 ? 1 : 0 }));
      gsap.set(steps, { opacity: 0.28 });
      if (steps[0]) gsap.set(steps[0], { opacity: 1 });

      const tl = gsap.timeline({
        defaults: { ease: 'power2.out' },
        scrollTrigger: {
          trigger: section,
          start: 'top top',
          end: 'bottom bottom',
          scrub: 0.8,
          pin,
          pinSpacing: false,
          anticipatePin: 1,
          invalidateOnRefresh: true,
        },
      });

      cards.forEach((card, i) => {
        const at = i;

        if (i > 0) {
          tl.to(card, { opacity: 1, y: 0, scale: 1, duration: 0.42 }, at)
            .to(details[i], { height: 'auto', opacity: 1, duration: 0.34 }, at + 0.16)
            .to(steps[i], { opacity: 1, duration: 0.24 }, at)
            .to(steps[i - 1], { opacity: 0.28, duration: 0.24 }, at);
        }

        // Recede to make room for the next card.
        if (i < last) {
          tl.to(details[i], { height: 0, opacity: 0, duration: 0.3 }, at + 0.6)
            .to(card, { opacity: 0, y: -95, scale: 0.93, duration: 0.4, ease: 'power2.in' }, at + 0.64);
        }
      });

      // The light drifts, and the rail fills, across the whole sequence.
      tl.fromTo(
        glowRef.current,
        { xPercent: -18, yPercent: -12, scale: 0.85 },
        { xPercent: 20, yPercent: 14, scale: 1.2, ease: 'none', duration: cards.length },
        0,
      ).fromTo(
        railRef.current,
        { scaleY: 1 / cards.length },
        { scaleY: 1, ease: 'none', duration: cards.length },
        0,
      );

      return () => {
        tl.scrollTrigger?.kill();
        tl.kill();
        gsap.set([...cards, ...details.filter(Boolean), ...steps], { clearProps: 'all' });
      };
    });

    return () => media.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      aria-labelledby="why-heading"
      className="relative bg-ink-2/25 lg:h-[440vh]"
    >
      <div
        ref={pinRef}
        className="relative flex min-h-svh w-full items-center overflow-hidden py-28 lg:h-svh lg:py-0"
      >
        <div aria-hidden className="absolute inset-0 -z-10">
          <div className="bg-grid absolute inset-0 opacity-30 [mask-image:radial-gradient(ellipse_60%_60%_at_60%_50%,black,transparent)]" />
          <div ref={glowRef} className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
            <AmbientGlow className="left-0 top-0 size-[42rem] -translate-x-1/2 -translate-y-1/2" intensity={0.14} />
          </div>
        </div>

        <Container className="relative">
          <div className="grid gap-14 lg:grid-cols-[0.82fr_1.18fr] lg:items-center lg:gap-20">
            {/* ---- Standing column ---- */}
            <div>
              <Reveal>
                <span className="flex items-center gap-4">
                  <span className="font-mono text-[0.6875rem] tracking-[0.18em] text-accent/70 tnum">02</span>
                  <Eyebrow>Why businesses choose us</Eyebrow>
                </span>
              </Reveal>
              <Reveal delay={0.06}>
                <h2
                  id="why-heading"
                  className="mt-6 text-balance-tight font-display text-[clamp(2.125rem,4.4vw,3.5rem)] font-semibold leading-[0.98] text-sheen"
                >
                  Four reasons the work
                  <br className="hidden sm:block" /> holds up.
                </h2>
              </Reveal>
              <Reveal delay={0.12}>
                <p className="mt-6 max-w-md text-[1.0625rem] leading-[1.65] text-muted sm:text-[1.1875rem]">
                  Anyone can promise a beautiful website. These are the things that decide whether it
                  earns its cost back.
                </p>
              </Reveal>

              {/* Step rail */}
              <div className="mt-12 hidden lg:block">
                <div className="relative flex gap-6">
                  <div className="relative w-px shrink-0 bg-line">
                    <span
                      ref={railRef}
                      aria-hidden
                      className="absolute inset-x-0 top-0 h-full origin-top bg-accent"
                    />
                  </div>
                  <ol className="flex flex-col gap-5">
                    {differentiators.map((item, i) => (
                      <li
                        key={item.id}
                        data-step
                        className="flex items-center gap-4 text-[0.9375rem] transition-opacity"
                      >
                        <span className="font-mono text-[0.6875rem] tracking-[0.16em] text-accent">
                          {pad(i + 1)}
                        </span>
                        <span className="font-medium tracking-[-0.01em] text-bone">{item.title}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              </div>
            </div>

            {/* ---- Card stack ---- */}
            <ul
              ref={stackRef}
              className="relative flex flex-col gap-5 lg:block lg:h-[27rem] lg:gap-0"
            >
              {differentiators.map((item, i) => {
                const Icon = item.icon;
                return (
                  <li
                    key={item.id}
                    data-card
                    className="lg:absolute lg:inset-0 lg:flex lg:items-center lg:will-change-transform"
                  >
                    <div className="edge-light relative w-full overflow-hidden rounded-[1.75rem] border border-line bg-[linear-gradient(158deg,rgba(255,255,255,0.075)_0%,rgba(255,255,255,0.02)_40%,rgba(255,255,255,0.006)_100%)] p-8 shadow-card backdrop-blur-xl sm:p-11">
                      {/* Ghost numeral bled off the right edge for depth */}
                      <span
                        aria-hidden
                        className="pointer-events-none absolute -right-3 -top-5 select-none font-display text-[9rem] font-semibold leading-none tracking-[-0.07em] text-white/[0.028] tnum"
                      >
                        {pad(i + 1)}
                      </span>

                      <div className="relative flex items-center justify-between gap-6">
                        <span className="grid size-[3.25rem] place-items-center rounded-2xl border border-accent/25 bg-[linear-gradient(150deg,rgba(254,119,67,0.2),rgba(254,119,67,0.06))] text-accent shadow-[inset_0_1px_0_0_rgba(255,255,255,0.14)]">
                          <Icon className="size-5" aria-hidden />
                        </span>
                        <span className="font-mono text-[0.6875rem] tracking-[0.2em] text-muted-2 tnum">
                          {pad(i + 1)} / {pad(differentiators.length)}
                        </span>
                      </div>

                      <h3 className="relative mt-8 font-display text-[1.625rem] font-semibold leading-[1.08] tracking-[-0.04em] text-bone sm:text-[2.125rem]">
                        {item.headline}
                      </h3>

                      {/* Expanding detail */}
                      <div data-expand className="relative overflow-hidden">
                        <p className="max-w-xl pt-5 text-[1.0625rem] leading-[1.68] text-muted">
                          {item.body}
                        </p>
                        <dl className="mt-8 flex flex-wrap gap-x-12 gap-y-5 border-t border-line pt-7">
                          {item.proof.map((p) => (
                            <div key={p.label}>
                              <dt className="text-[0.6875rem] uppercase tracking-[0.18em] text-muted-2">
                                {p.label}
                              </dt>
                              <dd className="mt-2 font-display text-[1.375rem] font-semibold leading-none tracking-[-0.03em] text-accent tnum">
                                {p.value}
                              </dd>
                            </div>
                          ))}
                        </dl>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        </Container>
      </div>
    </section>
  );
}
