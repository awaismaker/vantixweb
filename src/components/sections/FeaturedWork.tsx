'use client';

import { useRef } from 'react';
import { featuredProjects } from '@/data/work';
import { gsap, mm } from '@/lib/gsap';
import { EASE } from '@/lib/motion';
import { useIsomorphicLayoutEffect } from '@/hooks/useIsomorphicLayoutEffect';
import { Container } from '@/components/ui/Container';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { ButtonLink } from '@/components/ui/Button';
import { Reveal } from '@/components/ui/Reveal';
import { ProjectCard } from '@/components/ui/ProjectCard';
import { AmbientGlow } from '@/components/ui/AmbientGlow';

/**
 * SECTION 3 — Featured Work. Hover animation only, by design.
 *
 * Composition is deliberately asymmetric: one full-width lead case study with
 * an off-centre 1.32 : 1 split, then two supporting cards. An equal 3-up grid
 * gives all three projects the same voice, which reads as a template and wastes
 * the strongest work on the page.
 */
export function FeaturedWork() {
  const [lead, ...supporting] = featuredProjects;
  const sectionRef = useRef<HTMLElement>(null);

  /**
   * Depth on the lead card: the preview and the copy drift past each other in
   * opposite directions as the card crosses the viewport. Total separation is
   * only 44px — enough to register as two planes rather than one flat panel,
   * small enough that the card never looks like it is falling apart.
   *
   * Desktop only. On a phone the card is stacked, so counter-drift would just
   * read as jitter.
   */
  useIsomorphicLayoutEffect(() => {
    const media = gsap.matchMedia();

    media.add(mm.isDesktop, () => {
      const section = sectionRef.current;
      const card = section?.querySelector<HTMLElement>('[data-lead-card]');
      const plate = section?.querySelector<HTMLElement>('[data-lead-media]');
      const copy = section?.querySelector<HTMLElement>('[data-lead-copy]');
      if (!card || !plate || !copy) return;

      const drift = (el: HTMLElement, distance: number) =>
        gsap.fromTo(
          el,
          { y: -distance },
          {
            y: distance,
            ease: EASE.scrub,
            scrollTrigger: {
              trigger: card,
              start: 'top bottom',
              end: 'bottom top',
              scrub: true,
              invalidateOnRefresh: true,
            },
          },
        );

      const a = drift(plate, 14);
      const b = drift(copy, -8);

      return () => {
        [a, b].forEach((t) => {
          t.scrollTrigger?.kill();
          t.kill();
        });
        gsap.set([plate, copy], { clearProps: 'transform' });
      };
    });

    return () => media.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      id="work"
      aria-labelledby="work-heading"
      className="relative py-28 lg:py-40"
    >
      {/* One warm light source behind the lead card, so the eye lands there first */}
      <div aria-hidden className="absolute inset-0 -z-10 overflow-hidden">
        <AmbientGlow className="left-[-8rem] top-[22%] size-[34rem]" intensity={0.075} />
        <AmbientGlow className="right-[-10rem] bottom-[8%] size-[30rem]" intensity={0.05} color="cool" />
      </div>

      <Container>
        <SectionHeader
          index="01"
          eyebrow="Selected work"
          title={<span id="work-heading">Websites that changed the numbers.</span>}
          description="Three recent builds where design, speed and strategy were judged on business results rather than applause."
          actions={
            <ButtonLink href="/work" variant="secondary" withArrow>
              All projects
            </ButtonLink>
          }
        />

        <ul className="mt-16 space-y-6 lg:mt-24">
          {lead && (
            <Reveal as="li" scale={0.99}>
              <div data-lead-card>
                <ProjectCard project={lead} variant="wide" index={1} />
              </div>
            </Reveal>
          )}

          {supporting.length > 0 && (
            <li>
              <ul className="grid gap-6 md:grid-cols-2">
                {supporting.map((project, i) => (
                  <Reveal as="li" key={project.slug} delay={i * 0.11} scale={0.985} className="h-full">
                    <ProjectCard project={project} index={i + 2} />
                  </Reveal>
                ))}
              </ul>
            </li>
          )}
        </ul>

        {/* Quiet closing line — turns the grid into an edited selection */}
        <Reveal delay={0.1}>
          <p className="mt-12 flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-line pt-8 text-[0.875rem] text-muted-2">
            <span className="text-muted">Three of forty-plus shipped.</span>
            <span aria-hidden>·</span>
            <span>Every figure is real, not filler.</span>
          </p>
        </Reveal>
      </Container>
    </section>
  );
}
