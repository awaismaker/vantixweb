'use client';

import { useRef } from 'react';
import Link from 'next/link';
import { gsap, mm } from '@/lib/gsap';
import { useIsomorphicLayoutEffect } from '@/hooks/useIsomorphicLayoutEffect';
import { Container } from '@/components/ui/Container';
import { StatPanel, VitalsPanel } from '@/components/ui/UiPanels';
import { site } from '@/lib/site';

/**
 * CINEMATIC SECTION 4 — the closing statement.
 *
 * A single light source blooms behind the headline as the section is scrolled
 * into place, the lines rise out of their masks, and everything settles rather
 * than exiting — the page ends on a held note instead of a cut.
 */
export function FinalCta() {
  const sectionRef = useRef<HTMLElement>(null);
  const pinRef = useRef<HTMLDivElement>(null);
  const orbRef = useRef<HTMLDivElement>(null);
  const orbInnerRef = useRef<HTMLDivElement>(null);

  useIsomorphicLayoutEffect(() => {
    const media = gsap.matchMedia();

    media.add(mm.isDesktop, () => {
      const section = sectionRef.current;
      const pin = pinRef.current;
      const orb = orbRef.current;
      if (!section || !pin || !orb) return;

      const lines = gsap.utils.toArray<HTMLElement>(section.querySelectorAll('[data-cta-line] > span'));
      const fades = gsap.utils.toArray<HTMLElement>(section.querySelectorAll('[data-cta-fade]'));

      gsap.set(lines, { yPercent: 118 });
      gsap.set(fades, { opacity: 0, y: 26 });
      gsap.set(orb, { scale: 0.42, opacity: 0.3, yPercent: 14 });

      const tl = gsap.timeline({
        defaults: { ease: 'power2.out' },
        scrollTrigger: {
          trigger: section,
          start: 'top top',
          end: 'bottom bottom',
          scrub: 0.9,
          pin,
          pinSpacing: false,
          anticipatePin: 1,
          invalidateOnRefresh: true,
        },
      });

      tl.to(orb, { scale: 1.18, opacity: 0.82, yPercent: -4, duration: 0.72, ease: 'none' }, 0)
        .to(lines, { yPercent: 0, duration: 0.4, stagger: 0.09, ease: 'expo.out' }, 0.08)
        .to(fades, { opacity: 1, y: 0, duration: 0.32, stagger: 0.07 }, 0.42)
        // Held resolve — the light keeps breathing, nothing leaves the frame.
        .to(orb, { scale: 1.3, opacity: 0.72, duration: 0.28, ease: 'none' }, 0.72);

      /* Gentle mouse parallax on the light source only. */
      const px = gsap.quickTo(orbInnerRef.current, 'x', { duration: 1.4, ease: 'power3.out' });
      const py = gsap.quickTo(orbInnerRef.current, 'y', { duration: 1.4, ease: 'power3.out' });
      const onMove = (e: MouseEvent) => {
        px((e.clientX / window.innerWidth - 0.5) * 60);
        py((e.clientY / window.innerHeight - 0.5) * 40);
      };
      window.addEventListener('mousemove', onMove, { passive: true });

      return () => {
        window.removeEventListener('mousemove', onMove);
        tl.scrollTrigger?.kill();
        tl.kill();
        gsap.set([...lines, ...fades, orb], { clearProps: 'all' });
      };
    });

    return () => media.revert();
  }, []);

  return (
    <section ref={sectionRef} aria-labelledby="cta-heading" className="relative lg:h-[260vh]">
      <div
        ref={pinRef}
        className="relative flex min-h-svh w-full items-center justify-center overflow-hidden py-32 lg:h-svh lg:py-0"
      >
        {/* ---- The sphere ---- */}
        <div
          aria-hidden
          ref={orbRef}
          className="pointer-events-none absolute left-1/2 top-[54%] -translate-x-1/2 -translate-y-1/2 will-change-transform"
        >
          <div ref={orbInnerRef} className="animate-float-slower">
            <div className="relative size-[min(78vw,44rem)]">
              {/* Core */}
              <div className="absolute inset-0 rounded-full bg-[radial-gradient(circle_at_36%_30%,#ffd0b4_0%,#fe7743_34%,#c8461a_62%,transparent_74%)] opacity-90 blur-[2px]" />
              {/* Bloom */}
              <div className="absolute inset-[-22%] rounded-full bg-accent opacity-30 blur-[110px]" />
              {/* Rim light */}
              <div className="absolute inset-0 rounded-full shadow-[inset_0_0_120px_40px_rgba(11,15,25,0.86)]" />
            </div>
          </div>
        </div>

        {/* ---- Peripheral product surfaces ----
            Two panels, far out on opposite diagonals and well clear of the
            headline's measure, so the closing statement keeps its whitespace.
            They sit *behind* the darkening layer below, which is what stops
            them competing with the type: they read as the work continuing at
            the edge of frame rather than as content. */}
        <StatPanel
          aria-hidden
          depth="far"
          label="Qualified leads"
          value="1,284"
          delta="+63%"
          className="animate-float-slow pointer-events-none absolute left-[6%] top-[18%] hidden opacity-70 xl:block"
        />
        <VitalsPanel
          depth="far"
          className="animate-float-slower pointer-events-none absolute bottom-[16%] right-[6%] hidden opacity-70 xl:block"
        />

        {/* Keeps the type readable over the light */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_72%_62%_at_50%_50%,rgba(11,15,25,0.86),rgba(11,15,25,0.45)_58%,transparent_78%)]"
        />
        <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-ink to-transparent" />

        <Container className="relative text-center">
          <h2
            id="cta-heading"
            className="mx-auto max-w-5xl font-display text-[clamp(2.4rem,7vw,5.5rem)] font-semibold leading-[0.95] tracking-[-0.05em]"
          >
            {['Your Website Should Be', 'Your Best Salesperson.'].map((line, i) => (
              <span key={line} data-cta-line className="block overflow-hidden pb-[0.06em]">
                <span className="block will-change-transform">
                  {i === 1 ? (
                    <>
                      Your Best{' '}
                      <em className="font-editorial font-normal italic tracking-[-0.02em] text-accent">
                        Salesperson.
                      </em>
                    </>
                  ) : (
                    line
                  )}
                </span>
              </span>
            ))}
          </h2>

          <p
            data-cta-fade
            className="mx-auto mt-8 max-w-xl text-lg leading-relaxed text-bone/75 sm:text-xl"
          >
            Let&rsquo;s build something exceptional together.
          </p>

          <div data-cta-fade className="mt-11 flex flex-wrap items-center justify-center gap-3.5">
            <Link
              href="/start-project"
              className="inline-flex items-center justify-center font-medium bg-accent hover:bg-accent/90 text-ink px-7 py-4 rounded-full transition-all text-base shadow-[0_0_35px_rgba(254,119,67,0.4)] hover:shadow-[0_0_45px_rgba(254,119,67,0.6)]"
            >
              Start Your Project
            </Link>
          </div>

          <p data-cta-fade className="mt-10 text-[0.875rem] text-muted">
            Or email us directly at{' '}
            <a
              href={`mailto:${site.email}`}
              className="text-muted underline decoration-line-2 underline-offset-4 transition-colors hover:text-accent hover:decoration-accent"
            >
              {site.email}
            </a>
            , or call{' '}
            <a
              href={`tel:${site.phoneHref}`}
              className="text-muted underline decoration-line-2 underline-offset-4 transition-colors hover:text-accent hover:decoration-accent"
            >
              {site.phone}
            </a>
            .
          </p>
        </Container>
      </div>
    </section>
  );
}