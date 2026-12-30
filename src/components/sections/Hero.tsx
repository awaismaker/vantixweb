'use client';

import { useEffect, useRef } from 'react';
import { MoveDown } from 'lucide-react';
import { gsap, ScrollTrigger, mm } from '@/lib/gsap';
import { cn } from '@/lib/utils';
import { useIsomorphicLayoutEffect } from '@/hooks/useIsomorphicLayoutEffect';
import { Container } from '@/components/ui/Container';
import { ButtonLink } from '@/components/ui/Button';
import { Eyebrow } from '@/components/ui/SectionHeader';
import { MacBook } from '@/components/ui/MacBook';
import { SiteMockup } from '@/components/ui/SiteMockup';
import { AmbientGlow } from '@/components/ui/AmbientGlow';
import { VitalsPanel, NotificationPanel } from '@/components/ui/UiPanels';

/**
 * CINEMATIC SECTION 1 — the hero.
 *
 * On desktop the section is 340vh tall and its first screen is pinned. Scroll
 * progress scrubs a single timeline that: retires the copy, flattens the
 * laptop's rotation, flies the screen to the centre of the viewport, scales it
 * until it fills the frame, dissolves the hardware, then pulls the mockup's own
 * UI layers apart before handing over to the next section.
 *
 * Mobile and reduced-motion visitors get a static hero with a gentle fade — no
 * pinning, no scroll hijack, no layout dependence on JS.
 */
export function Hero() {
  const sectionRef = useRef<HTMLElement>(null);
  const pinRef = useRef<HTMLDivElement>(null);
  const copyRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const tiltRef = useRef<HTMLDivElement>(null);
  const cueRef = useRef<HTMLDivElement>(null);

  /* ---------------- Entrance (runs for everyone, respects reduced motion) ---
   * Kept short on purpose: the h1 is the LCP element, so it is masked for as
   * little time as possible. Runs in a layout effect so the start state is in
   * place before the first paint rather than flashing in and out.
   */
  useIsomorphicLayoutEffect(() => {
    const ctx = gsap.context(() => {
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reduce) {
        gsap.set('[data-hero-in]', { opacity: 1, y: 0 });
        gsap.set('[data-hero-line] > span', { yPercent: 0 });
        return;
      }

      gsap
        .timeline({ defaults: { ease: 'expo.out' } })
        .from('[data-hero-line] > span', { yPercent: 118, duration: 0.95, stagger: 0.07 }, 0)
        .from('[data-hero-in]', { opacity: 0, y: 22, duration: 0.9, stagger: 0.07 }, 0.24)
        .from(stageRef.current, { opacity: 0, y: 46, scale: 0.94, duration: 1.5 }, 0.14);
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  /* ---------------- Scroll choreography ------------------------------------ */
  useEffect(() => {
    const media = gsap.matchMedia();

    media.add(mm.isDesktop, () => {
      const section = sectionRef.current;
      const pin = pinRef.current;
      const stage = stageRef.current;
      const tilt = tiltRef.current;
      if (!section || !pin || !stage || !tilt) return;

      const screen = stage.querySelector<HTMLElement>('[data-mb="screen"]');
      if (!screen) return;

      // The floating panels retire with the hardware: once the screen starts
      // filling the viewport they would only be in the way.
      const hardware = stage.querySelectorAll<HTMLElement>(
        '[data-mb="bezel-bg"], [data-mb="bezel-detail"], [data-mb="base"], [data-mb="glare"], [data-hero-float]',
      );
      const layer = (name: string) => stage.querySelector<HTMLElement>(`[data-layer="${name}"]`);

      /**
       * Geometry is measured with every transform cleared, so the numbers
       * describe the *layout* position of the screen. Recomputed on refresh
       * (resize, font load, route change) and read through function-based
       * tween values so the timeline always targets fresh values.
       */
      let target = { scale: 3, dx: 0, dy: 0 };

      const measure = () => {
        gsap.set([stage, tilt], { clearProps: 'all' });

        const stageBox = stage.getBoundingClientRect();
        const screenBox = screen.getBoundingClientRect();
        const vw = window.innerWidth;
        const vh = window.innerHeight;

        target = {
          scale: Math.max(vw / screenBox.width, vh / screenBox.height) * 1.06,
          dx: vw / 2 - (screenBox.left + screenBox.width / 2),
          dy: vh / 2 - (screenBox.top + screenBox.height / 2),
        };

        // Scale around the screen's centre so the zoom stays locked to it.
        gsap.set(stage, {
          transformOrigin: `${screenBox.left - stageBox.left + screenBox.width / 2}px ${
            screenBox.top - stageBox.top + screenBox.height / 2
          }px`,
          rotateX: 8,
          rotateY: -13,
          scale: 0.97,
        });
      };

      measure();
      ScrollTrigger.addEventListener('refreshInit', measure);

      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          trigger: section,
          start: 'top top',
          end: 'bottom bottom',
          scrub: 1,
          pin,
          pinSpacing: false,
          anticipatePin: 1,
          invalidateOnRefresh: true,
        },
      });

      // 1 — the copy takes its leave
      tl.to(cueRef.current, { opacity: 0, duration: 0.05 }, 0)
        .to(copyRef.current, { opacity: 0, y: -80, filter: 'blur(10px)', duration: 0.24, ease: 'power1.in' }, 0)

        // 2 — the laptop straightens, travels to centre and zooms
        .to(stage, { rotateX: 0, rotateY: 0, duration: 0.34, ease: 'power2.out' }, 0)
        .to(
          stage,
          { x: () => target.dx, y: () => target.dy, duration: 0.62, ease: 'power2.inOut' },
          0.02,
        )
        .to(stage, { scale: () => target.scale, duration: 0.74, ease: 'power2.in' }, 0.02)

        // 3 — the hardware dissolves, leaving only the website
        .to(hardware, { opacity: 0, duration: 0.26 }, 0.2)
        .to(screen, { borderRadius: 0, duration: 0.26 }, 0.2)

        // 4 — the interface separates into planes
        .to(layer('nav'), { yPercent: -260, opacity: 0, duration: 0.3 }, 0.5)
        .to(layer('type'), { yPercent: -12, scale: 1.05, duration: 0.42 }, 0.5)
        .to(layer('grid'), { yPercent: 62, scale: 1.1, opacity: 0.2, duration: 0.42 }, 0.5)
        .to(layer('stat'), { yPercent: 260, opacity: 0, duration: 0.32 }, 0.52)

        // 5 — hand over to the next section
        .to(stage, { opacity: 0, duration: 0.1, ease: 'power2.in' }, 0.9);

      /* -------- Mouse-follow: subtle tilt + a warm reflection on the glass -- */
      const rotY = gsap.quickTo(tilt, 'rotateY', { duration: 0.9, ease: 'power3.out' });
      const rotX = gsap.quickTo(tilt, 'rotateX', { duration: 0.9, ease: 'power3.out' });

      const onMove = (e: MouseEvent) => {
        if ((tl.scrollTrigger?.progress ?? 0) > 0.1) return;
        const cx = e.clientX / window.innerWidth - 0.5;
        const cy = e.clientY / window.innerHeight - 0.5;
        rotY(cx * 9);
        rotX(-cy * 6);
        const box = screen.getBoundingClientRect();
        screen.style.setProperty('--gx', `${((e.clientX - box.left) / box.width) * 100}%`);
        screen.style.setProperty('--gy', `${((e.clientY - box.top) / box.height) * 100}%`);
      };

      window.addEventListener('mousemove', onMove, { passive: true });

      return () => {
        window.removeEventListener('mousemove', onMove);
        ScrollTrigger.removeEventListener('refreshInit', measure);
        tl.scrollTrigger?.kill();
        tl.kill();
        gsap.set([stage, tilt], { clearProps: 'all' });
      };
    });

    // Below lg: no pinning. The laptop simply drifts as it enters view.
    media.add(mm.isMobile, () => {
      const stage = stageRef.current;
      if (!stage) return;
      const tween = gsap.fromTo(
        stage,
        { y: 0 },
        {
          y: -40,
          ease: 'none',
          scrollTrigger: { trigger: sectionRef.current, start: 'top top', end: 'bottom top', scrub: true },
        },
      );
      return () => {
        tween.scrollTrigger?.kill();
        tween.kill();
      };
    });

    return () => media.revert();
  }, []);

  return (
    <section ref={sectionRef} aria-labelledby="hero-heading" className="relative lg:h-[340vh]">
      {/* `pt-28` is the navigation clearance and must never be removed: the
          header is `fixed`, so it takes no space in flow. An earlier revision
          used `lg:py-0` here, which let `items-center` centre a copy block
          taller than the viewport — pushing the first heading line above the
          fold, where it was both clipped and hidden behind the nav. Padding
          bounds the centring box, so content can never reach the header. */}
      <div
        ref={pinRef}
        className="relative flex min-h-svh w-full items-center overflow-hidden pb-20 pt-28 lg:h-svh lg:overflow-visible lg:pb-16 lg:pt-28"
      >
        {/* ---- Ambience ----
             Three sources instead of one: a warm key light top-left, a cool
             fill on the right for colour separation, and a tight warm pool
             under the laptop. A single glow read flat and cheap. */}
        <div aria-hidden className="absolute inset-0 -z-10 overflow-hidden">
          <div className="bg-grid absolute inset-0 opacity-[0.45] [mask-image:radial-gradient(ellipse_70%_60%_at_42%_32%,black,transparent)]" />
          <AmbientGlow className="-left-52 top-[-16rem] size-[42rem]" intensity={0.15} animated />
          <AmbientGlow className="right-[-16rem] top-[18%] size-[36rem]" intensity={0.11} color="cool" animated />
          {/* Horizon: lifts the composition off a flat black field */}
          <div className="absolute inset-x-0 top-[62%] h-px bg-[linear-gradient(to_right,transparent,rgba(255,255,255,0.07)_35%,rgba(254,119,67,0.14)_58%,transparent)]" />
          <div className="absolute inset-x-0 bottom-0 h-64 bg-gradient-to-t from-ink via-ink/70 to-transparent" />
        </div>

        <Container className="relative">
          {/* Asymmetric split — the visual carries more width than the copy,
              and sits slightly lower, which reads as art direction rather
              than a two-column template. */}
          <div className="grid items-center gap-16 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:gap-10 xl:gap-16">
            {/* ---- Copy ----
                 `containerType: inline-size` makes this column a query
                 container so the display heading can be sized against the width
                 it actually occupies (cqw) rather than the viewport (vw). That
                 is what guarantees the longest line always fits on one line. */}
            <div
              ref={copyRef}
              className="relative z-10 max-w-2xl will-change-transform"
              style={{ containerType: 'inline-size' }}
            >
              <div data-hero-in>
                <Eyebrow>Web design &amp; development studio</Eyebrow>
              </div>

              {/* Display size = min(column width, viewport height), clamped.
                  · 12.8cqw — the longest line ("Grow Businesses.") measures
                    ~7.24× the font size, so 0.128 × column width keeps it on
                    one line with a safety margin at every width.
                  · 10.5vh — caps the size on short windows so the whole block
                    still fits between the nav and the fold.
                  · 4.75rem ceiling preserves the intended editorial scale.
                  The global `text-wrap: balance` for headings is overridden to
                  `wrap`: the line breaks are authored deliberately, one span
                  per line, and normal wrapping is the safe failure mode if a
                  fallback font ever measures wider than expected. */}
              <h1
                id="hero-heading"
                className="mt-[clamp(1rem,2.6vh,2rem)] font-display text-[clamp(2.5rem,min(12.8cqw,10.5vh),4.75rem)] font-semibold leading-[0.95] tracking-[-0.048em] [text-wrap:wrap]"
              >
                {['We Build Digital', 'Experiences That', 'Grow Businesses.'].map((line, i) => (
                  <span
                    key={line}
                    data-hero-line
                    // The mask needs bottom padding or `overflow-hidden` clips
                    // the descender in "Experiences" at this leading. The
                    // matching negative top margin on lines 2+ keeps the visual
                    // line advance at exactly 0.95em.
                    className={cn('block overflow-hidden pb-[0.14em]', i > 0 && '-mt-[0.14em]')}
                  >
                    <span className="block will-change-transform">
                      {i === 1 ? (
                        <>
                          <em className="font-editorial font-normal italic tracking-[-0.02em]">Experiences</em> That
                        </>
                      ) : (
                        line
                      )}
                    </span>
                  </span>
                ))}
              </h1>

              {/* Measured at 62ch so the line length stays in the comfortable
                  45–75 character reading band at every breakpoint. */}
              {/* Gaps scale with viewport height, so on a short window the
                  block compresses rather than overflowing its container. */}
              <p
                data-hero-in
                className="mt-[clamp(0.875rem,2.2vh,1.75rem)] max-w-[34rem] text-[1.0625rem] leading-[1.65] text-bone/70 sm:text-[1.1875rem]"
              >
                Premium custom websites engineered for ambitious businesses that want to stand out,
                attract more customers, and grow faster.
              </p>

              <div
                data-hero-in
                className="mt-[clamp(1.25rem,3.2vh,2.5rem)] flex flex-wrap items-center gap-3"
              >
                <ButtonLink href="/work" size="lg" withArrow>
                  View Our Work
                </ButtonLink>
              </div>

              {/* Proof strip. Figures now lead at 2rem with tabular numerals and
                  hairline dividers, so it reads as a credential bar rather than
                  three stray labels. */}
              {/* Supplementary proof. Withheld below 700px of viewport height —
                  on a short window the headline, subhead and calls to action
                  have to win the space. */}
              <dl
                data-hero-in
                className="mt-[clamp(1.5rem,4vh,3.5rem)] hidden grid-cols-3 border-t border-line pt-[clamp(1rem,2.4vh,2rem)] sm:max-w-lg [@media(min-height:700px)]:grid"
              >
                {[
                  ['95+', 'Lighthouse standard'],
                  ['40+', 'Sites shipped'],
                  ['1 yr', 'Hosting included'],
                ].map(([value, label], i) => (
                  <div key={label} className={i > 0 ? 'border-l border-line pl-4 sm:pl-6' : 'pr-4'}>
                    <dt className="sr-only">{label}</dt>
                    <dd>
                      <span className="block font-display text-[1.75rem] font-semibold leading-none tracking-[-0.04em] text-bone tnum sm:text-[2rem]">
                        {value}
                      </span>
                      <span className="mt-2.5 block text-[0.75rem] leading-tight text-muted-2 sm:text-[0.8125rem]">
                        {label}
                      </span>
                    </dd>
                  </div>
                ))}
              </dl>
            </div>

            {/* ---- Laptop stage ---- */}
            <div className="relative lg:translate-y-6 xl:pl-6" style={{ perspective: '1500px' }}>
              {/* Layered pool of light: broad ambient, then a tighter warm core
                  directly behind the screen so the device separates from the
                  background instead of floating on it. */}
              <AmbientGlow
                className="left-1/2 top-1/2 size-[28rem] -translate-x-1/2 -translate-y-1/2 lg:size-[38rem]"
                intensity={0.14}
              />
              <AmbientGlow
                className="left-1/2 top-[46%] size-[17rem] -translate-x-1/2 -translate-y-1/2 lg:size-[22rem]"
                intensity={0.17}
              />
              <div ref={stageRef} className="relative will-change-transform">
                <div ref={tiltRef} className="will-change-transform" style={{ transformStyle: 'preserve-3d' }}>
                  <MacBook>
                    <SiteMockup variant="studio" />
                  </MacBook>
                </div>

                {/* ---- Floating product surfaces ----
                     Two panels, not five. They exist to say what the work
                     produces — measurable speed and inbound bookings — which is
                     the hero's actual claim. They sit on opposite diagonals so
                     the composition stays balanced, drift on offset cycles so
                     they never move in lockstep, and are withheld below lg
                     where they would crowd the headline. */}
                <VitalsPanel
                  data-hero-float
                  depth="far"
                  className="animate-float-slow absolute -left-10 bottom-[16%] hidden lg:block xl:-left-16"
                />
                <NotificationPanel
                  data-hero-float
                  className="animate-float-slower absolute -right-6 top-[6%] hidden lg:block xl:-right-12"
                />
              </div>
            </div>
          </div>
        </Container>

        {/* ---- Scroll cue ---- */}
        <div
          ref={cueRef}
          aria-hidden
          className="absolute inset-x-0 bottom-8 hidden justify-center lg:flex"
        >
          <span className="inline-flex items-center gap-2.5 text-[0.6875rem] uppercase tracking-[0.24em] text-muted-2">
            <MoveDown className="size-3.5 animate-bounce text-accent [animation-duration:2.2s]" />
            Scroll
          </span>
        </div>
      </div>
    </section>
  );
}
