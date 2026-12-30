'use client';

import { useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowUpRight } from 'lucide-react';
import { caseStudyProjects } from '@/data/work';
import { gsap, mm } from '@/lib/gsap';
import { pad } from '@/lib/utils';
import { useIsomorphicLayoutEffect } from '@/hooks/useIsomorphicLayoutEffect';
import { Container } from '@/components/ui/Container';
import { SiteMockup } from '@/components/ui/SiteMockup';

/**
 * CINEMATIC SECTION 3 — Featured Case Study.
 *
 * A pinned, full-screen sequence. Each project's media is masked in with a
 * clip-path wipe while its own plate slowly de-zooms, the headline parallaxes
 * against it, and the outgoing copy lifts away. Three stories, one continuous
 * movement.
 */
export function CaseStudyScroll() {
  const sectionRef = useRef<HTMLElement>(null);
  const pinRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef<HTMLSpanElement>(null);

  useIsomorphicLayoutEffect(() => {
    const media = gsap.matchMedia();

    media.add(mm.isDesktop, () => {
      const section = sectionRef.current;
      const pin = pinRef.current;
      if (!section || !pin) return;

      const slides = gsap.utils.toArray<HTMLElement>(section.querySelectorAll('[data-slide]'));
      const last = slides.length - 1;

      slides.forEach((slide, i) => {
        const plate = slide.querySelector<HTMLElement>('[data-media]');
        gsap.set(slide, { zIndex: i + 1 });
        gsap.set(plate, { clipPath: i === 0 ? 'inset(0% 0% 0% 0%)' : 'inset(100% 0% 0% 0%)' });
      });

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

      slides.forEach((slide, i) => {
        const plate = slide.querySelector<HTMLElement>('[data-media]');
        const inner = slide.querySelector<HTMLElement>('[data-media-inner]');
        const numeral = slide.querySelector<HTMLElement>('[data-numeral]');
        const copy = gsap.utils.toArray<HTMLElement>(slide.querySelectorAll('[data-copy] > *'));
        const at = i;

        if (i > 0) {
          // Mask reveal — the new project wipes up over the previous one.
          tl.to(plate, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.6, ease: 'power3.inOut' }, at)
            .fromTo(
              copy,
              { y: 90, opacity: 0 },
              { y: 0, opacity: 1, duration: 0.5, stagger: 0.055 },
              at + 0.22,
            );
        }

        // Continuous de-zoom + counter-parallax on the oversized numeral.
        tl.fromTo(inner, { scale: 1.22 }, { scale: 1, ease: 'none', duration: 1.05 }, at).fromTo(
          numeral,
          { yPercent: 16 },
          { yPercent: -16, ease: 'none', duration: 1.05 },
          at,
        );

        if (i < last) {
          tl.to(copy, { y: -70, opacity: 0, duration: 0.34, ease: 'power2.in' }, at + 0.66);
        }
      });

      tl.fromTo(
        progressRef.current,
        { scaleX: 1 / slides.length },
        { scaleX: 1, ease: 'none', duration: slides.length },
        0,
      );

      return () => {
        tl.scrollTrigger?.kill();
        tl.kill();
        slides.forEach((s) => gsap.set(s.querySelectorAll('[data-media], [data-copy] > *'), { clearProps: 'all' }));
      };
    });

    return () => media.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      aria-labelledby="case-heading"
      className="relative bg-ink lg:h-[400vh]"
    >
      <h2 id="case-heading" className="sr-only">
        Featured case studies
      </h2>

      <div ref={pinRef} className="relative w-full overflow-hidden lg:h-svh">
        {caseStudyProjects.map((project, i) => (
          <article
            key={project.slug}
            data-slide
            className="relative min-h-[92svh] overflow-hidden border-b border-line lg:absolute lg:inset-0 lg:min-h-0 lg:border-0"
          >
            {/* ---- Media plate ---- */}
            <div data-media className="absolute inset-0 will-change-[clip-path]">
              <div data-media-inner className="absolute inset-0 will-change-transform">
                {project.previewImage ? (
                  <Image
                    src={project.previewImage}
                    alt={`${project.title} website preview`}
                    fill
                    sizes="100vw"
                    className="object-cover object-top"
                  />
                ) : (
                  project.mockup && <SiteMockup variant={project.mockup} className="size-full" />
                )}
              </div>
              {/* Legibility scrim. Mockups are deliberately pushed well back:
                  several of them are light designs, and at full-bleed they
                  would otherwise fight both the type and the dark theme. */}
              <div aria-hidden className="absolute inset-0 bg-ink/72" />
              <div
                aria-hidden
                className="absolute inset-0 bg-[linear-gradient(to_top,rgba(11,15,25,0.99)_0%,rgba(11,15,25,0.94)_26%,rgba(11,15,25,0.6)_62%,rgba(11,15,25,0.8)_100%)]"
              />
              <div
                aria-hidden
                className="absolute inset-0 bg-[linear-gradient(to_right,rgba(11,15,25,0.85),rgba(11,15,25,0.15)_66%)]"
              />
            </div>

            {/* ---- Oversized index numeral ---- */}
            <span
              data-numeral
              aria-hidden
              className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 font-display text-[26vw] font-semibold leading-none tracking-[-0.06em] text-white/[0.035] lg:right-10"
            >
              {pad(i + 1)}
            </span>

            {/* ---- Copy ---- */}
            <Container className="relative flex min-h-[92svh] flex-col justify-end pb-20 pt-32 lg:h-full lg:min-h-0 lg:pb-28 lg:pt-0">
              <div data-copy className="max-w-3xl">
                <div className="flex items-center gap-4">
                  <span className="font-mono text-[0.6875rem] tracking-[0.22em] text-accent">
                    {pad(i + 1)} / {pad(caseStudyProjects.length)}
                  </span>
                  <span aria-hidden className="h-px w-10 bg-accent/50" />
                  <span className="text-[0.6875rem] font-medium uppercase tracking-[0.22em] text-muted">
                    {project.industry}
                  </span>
                </div>

                <h3 className="mt-6 font-display text-[clamp(2.5rem,7vw,5.5rem)] font-semibold leading-[0.92] tracking-[-0.05em] text-bone">
                  {project.title}
                </h3>

                <p className="mt-6 max-w-2xl text-lg leading-relaxed text-muted sm:text-xl">
                  {project.story.challenge}
                </p>

                <dl className="mt-10 flex flex-wrap gap-x-12 gap-y-6">
                  {project.metrics.map((metric) => (
                    <div key={metric.label}>
                      <dd className="font-display text-[2rem] font-semibold leading-none tracking-[-0.04em] text-accent sm:text-[2.5rem]">
                        {metric.value}
                      </dd>
                      <dt className="mt-2 text-[0.8125rem] text-muted">{metric.label}</dt>
                    </div>
                  ))}
                </dl>

                <Link
                  href={`/work/${project.slug}`}
                  className="group mt-11 inline-flex items-center gap-2.5 rounded-full border border-line-2 bg-white/[0.04] px-6 py-3 text-[0.9375rem] font-medium text-bone backdrop-blur-md transition-colors duration-500 hover:border-accent/50 hover:bg-accent/10"
                >
                  Read the case study
                  <ArrowUpRight
                    aria-hidden
                    className="size-4 text-accent transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  />
                </Link>
              </div>
            </Container>
          </article>
        ))}

        {/* ---- Sequence progress ---- */}
        <div
          aria-hidden
          className="absolute inset-x-0 bottom-0 z-20 hidden h-px bg-line lg:block"
        >
          <span ref={progressRef} className="block h-full origin-left bg-accent" />
        </div>
      </div>
    </section>
  );
}
