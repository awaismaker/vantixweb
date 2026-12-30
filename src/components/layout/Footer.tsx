'use client';

import { useRef } from 'react';
import Link from 'next/link';
import { ArrowUp } from 'lucide-react';
import { site, footerNav, socials } from '@/lib/site';
import { gsap, prefersReducedMotion } from '@/lib/gsap';
import { EASE } from '@/lib/motion';
import { useIsomorphicLayoutEffect } from '@/hooks/useIsomorphicLayoutEffect';
import { Container } from '@/components/ui/Container';
import { LogoMark } from '@/components/ui/Logo';

export function Footer() {
  const year = new Date().getFullYear();
  const rootRef = useRef<HTMLElement>(null);
  const markRef = useRef<HTMLSpanElement>(null);

  /**
   * Two quiet gestures, no more. The footer is a resting place, so it gets the
   * least motion on the page.
   *
   * · The oversized wordmark rises slightly as the footer comes into view,
   *   which lets it feel anchored to the page rather than pasted on the end.
   * · The link columns settle in with a short stagger.
   */
  useIsomorphicLayoutEffect(() => {
    const root = rootRef.current;
    if (!root || prefersReducedMotion()) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        markRef.current,
        { yPercent: 14 },
        {
          yPercent: -4,
          ease: EASE.scrub,
          scrollTrigger: { trigger: root, start: 'top bottom', end: 'bottom bottom', scrub: true },
        },
      );

      gsap.from('[data-footer-col]', {
        opacity: 0,
        y: 20,
        duration: 0.95,
        stagger: 0.08,
        ease: EASE.out,
        scrollTrigger: { trigger: root, start: 'top 88%', once: true },
      });
    }, root);

    return () => ctx.revert();
  }, []);

  const toTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer ref={rootRef} className="relative overflow-hidden border-t border-line bg-ink">
      {/* Oversized wordmark bled off the bottom edge — a confident sign-off, and
          it fills what was otherwise dead space under the link columns. */}
      <span
        ref={markRef}
        aria-hidden
        className="pointer-events-none absolute inset-x-0 -bottom-6 select-none text-center font-display text-[22vw] font-semibold leading-none tracking-[-0.06em] text-white/[0.022] will-change-transform lg:-bottom-12"
      >
        {site.wordmark}
      </span>

      <Container className="relative py-16 lg:py-20">
        <div className="grid gap-12 lg:grid-cols-[1.4fr_2fr]">
          <div data-footer-col>
            <Link href="/" className="inline-flex items-center gap-2.5" aria-label={`${site.name} — home`}>
              <LogoMark className="size-7" />
              <span className="font-display text-[1.0625rem] font-semibold tracking-[-0.03em]">
                {site.wordmark}
              </span>
            </Link>
            <p className="mt-5 max-w-xs text-[0.9375rem] leading-[1.6] text-muted">{site.tagline}</p>
            <div className="mt-7 flex flex-wrap items-center gap-x-4 gap-y-2">
              <a
                href={`mailto:${site.email}`}
                className="inline-block font-display text-[1.0625rem] tracking-[-0.02em] text-bone underline decoration-line-2 decoration-1 underline-offset-[6px] transition-colors duration-500 hover:text-accent hover:decoration-accent"
              >
                {site.email}
              </a>
              <a
                href={`tel:${site.phoneHref}`}
                className="inline-block font-display text-[1.0625rem] tracking-[-0.02em] text-bone underline decoration-line-2 decoration-1 underline-offset-[6px] transition-colors duration-500 hover:text-accent hover:decoration-accent"
              >
                {site.phone}
              </a>
            </div>
            <p className="mt-2.5 max-w-xs text-[0.875rem] leading-relaxed text-muted-2">{site.location}</p>
          </div>

          <div className="grid gap-10 sm:grid-cols-3">
            {footerNav.map((group) => (
              <nav key={group.title} data-footer-col aria-label={group.title}>
                <h2 className="text-[0.6875rem] font-medium uppercase tracking-[0.22em] text-muted-2">
                  {group.title}
                </h2>
                <ul className="mt-6 space-y-3.5">
                  {group.items.map((item) => (
                    <li key={item.href + item.label}>
                      <Link
                        href={item.href}
                        className="group/link inline-flex items-center gap-2 text-[0.9375rem] text-muted transition-colors duration-300 hover:text-bone"
                      >
                        {/* Accent tick that slides in on hover — a small,
                            consistent reward for pointing at a link. */}
                        <span
                          aria-hidden
                          className="h-px w-0 bg-accent transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/link:w-3"
                        />
                        {item.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>
        </div>

        <div className="mt-16 flex flex-col-reverse gap-6 border-t border-line pt-8 lg:flex-row lg:items-center lg:justify-between">
          <p className="text-xs text-muted-2 min-[390px]:text-sm">
            © {year} {site.legalName}. All rights reserved.
          </p>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
            <ul aria-label="Social media" className="flex flex-wrap items-center gap-x-5 gap-y-2">
              {socials.map((s) => (
                <li key={s.label}>
                  <a
                    href={s.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm text-muted transition-colors duration-300 hover:text-accent"
                  >
                    {s.label}
                  </a>
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={toTop}
              className="group inline-flex shrink-0 items-center gap-2 rounded-full border border-line px-4 py-2 text-sm text-muted transition-colors duration-300 hover:border-line-2 hover:text-bone"
            >
              Back to top
              <ArrowUp
                aria-hidden
                className="size-3.5 transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:-translate-y-0.5"
              />
            </button>
          </div>
        </div>
      </Container>
    </footer>
  );
}
