import Link from 'next/link';
import Image from 'next/image';
import type { Project } from '@/data/work';
import { cn, pad } from '@/lib/utils';
import { GlassCard } from './GlassCard';
import { SiteMockup } from './SiteMockup';
import { ArrowBadge } from './Button';
import { CountUp } from './CountUp';
import { PhoneFrame } from './PhoneFrame';

/**
 * Framed website preview. The mockup sits inside real browser chrome, under a
 * glass sheen, with the project's headline result pinned to the bottom-left —
 * so the most persuasive fact on the card is impossible to miss.
 */
function Preview({
  project,
  className,
  showMetric = true,
}: {
  project: Project;
  className?: string;
  showMetric?: boolean;
}) {
  const headline = project.metrics[0];

  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-[1.15rem] border border-line bg-ink',
        'shadow-[inset_0_1px_0_0_rgba(255,255,255,0.07),0_20px_44px_-28px_rgba(0,0,0,0.9)]',
        className,
      )}
    >
      {/* Browser chrome */}
      <div className="flex items-center gap-1.5 border-b border-line bg-[linear-gradient(to_bottom,rgba(255,255,255,0.05),rgba(255,255,255,0.015))] px-3.5 py-2.5">
        <span aria-hidden className="size-[0.3125rem] rounded-full bg-white/16" />
        <span aria-hidden className="size-[0.3125rem] rounded-full bg-white/16" />
        <span aria-hidden className="size-[0.3125rem] rounded-full bg-white/16" />
        <span className="ml-2.5 truncate rounded-full bg-white/[0.045] px-2.5 py-0.5 text-[0.625rem] tracking-wide text-muted-2">
          {project.slug.replace(/-/g, '')}.com
        </span>
      </div>

      <div className="relative aspect-16/10 overflow-hidden">
        <div className="relative size-full origin-top transition-transform duration-[1200ms] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/card:scale-[1.045]">
          {project.previewImage ? (
            <Image
              src={project.previewImage}
              alt={`${project.title} website homepage preview`}
              fill
              sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
              className="object-cover object-top"
            />
          ) : (
            project.mockup && <SiteMockup variant={project.mockup} />
          )}
        </div>

        {/* Glass sheen across the screen, plus a foot shadow so the preview
            sits *in* the card rather than being pasted onto it. */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(106deg,rgba(255,255,255,0.09)_0%,rgba(255,255,255,0.02)_26%,transparent_46%)]"
        />
        {/* Short, soft foot shadow only. A tall scrim turned the light mockups
            (dental, commerce, finance) into grey fog — this grounds the preview
            without dulling the work it is meant to sell. */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[26%] bg-[linear-gradient(to_top,rgba(11,15,25,0.62),rgba(11,15,25,0.18)_55%,transparent)]"
        />

        {showMetric && headline && (
          <div className="absolute bottom-3.5 left-3.5 flex items-baseline gap-2 rounded-full border border-accent/25 bg-ink/70 px-3.5 py-1.5 backdrop-blur-md">
            <CountUp
              value={headline.value}
              duration={1.3}
              className="font-display text-[0.9375rem] font-semibold leading-none tracking-[-0.02em] text-accent"
            />
            <span className="text-[0.6875rem] leading-none text-bone/70">{headline.label}</span>
          </div>
        )}
      </div>
    </div>
  );
}

/* ==========================================================================
   Standard card — used in the 2-up and 3-up grids
   ========================================================================== */
function StandardCard({ project, index }: { project: Project; index?: number }) {
  // Projects with a real `websiteUrl` (an actual site to show, e.g.
  // SmileCraft) link straight out to it in a new tab. Everything else keeps
  // linking to its internal case-study route, exactly as before.
  const isExternal = Boolean(project.websiteUrl);
  const href = project.websiteUrl ?? `/work/${project.slug}`;
  const ctaLabel = isExternal ? 'View Website' : 'View Project';

  const content = (
    <>
      <div className="p-3 pb-0">
        <Preview project={project} />
      </div>

      <div className="relative flex flex-1 flex-col p-7 pt-6">
        {/* Oversized ghost index — depth behind the title without adding noise */}
        {index !== undefined && (
          <span
            aria-hidden
            className="pointer-events-none absolute -top-1 right-5 font-display text-[4.5rem] font-semibold leading-none tracking-[-0.06em] text-white/[0.035] tnum"
          >
            {pad(index)}
          </span>
        )}

        <div className="relative flex items-center gap-3">
          <span className="text-[0.6875rem] font-medium uppercase tracking-[0.2em] text-accent">
            {project.industry}
          </span>
          <span aria-hidden className="h-px flex-1 bg-line" />
          <span className="text-[0.6875rem] tracking-wide text-muted-2 tnum">{project.year}</span>
        </div>

        <h3 className="relative mt-4 font-display text-[1.5rem] font-semibold leading-[1.1] tracking-[-0.035em] text-bone transition-colors duration-500 group-hover/card:text-accent">
          {project.title}
        </h3>

        <p className="relative mt-3 flex-1 text-[0.9375rem] leading-[1.6] text-muted">
          {project.excerpt}
        </p>

        <div className="relative mt-7 flex items-center justify-between gap-4 border-t border-line pt-5">
          <span className="text-[0.9375rem] font-medium text-bone">{ctaLabel}</span>
          <ArrowBadge className="size-10" />
        </div>
      </div>
    </>
  );

  return (
    <GlassCard className="h-full">
      {isExternal ? (
        <a href={href} target="_blank" rel="noopener noreferrer" className="flex h-full flex-col outline-none">
          {content}
        </a>
      ) : (
        <Link href={href} className="flex h-full flex-col outline-none">
          {content}
        </Link>
      )}
    </GlassCard>
  );
}

/* ==========================================================================
   Wide card — the lead project. Asymmetric split, all three metrics shown.
   ========================================================================== */
function WideCard({ project, index }: { project: Project; index?: number }) {
  const isExternal = Boolean(project.websiteUrl);
  const href = project.websiteUrl ?? `/work/${project.slug}`;
  const ctaLabel = isExternal ? 'View Website' : 'Read the case study';
  const wideClassName = 'grid h-full outline-none lg:grid-cols-[1.32fr_1fr]';

  const content = (
    <>
        {/* data-lead-* are read by FeaturedWork, which drifts the imagery and
            the copy in opposite directions to build depth across the card. */}
        <div data-lead-media className="relative p-3.5 lg:p-5">
          <Preview project={project} showMetric={false} className="h-full" />

          {/* Handset overlapping the browser: these businesses are won on a
              phone, so a desktop-only presentation undersells the work. It
              breaks the card's rectangle, which is what stops the composition
              reading as another content box. */}
          {project.mobile && (
            <PhoneFrame
              variant={project.mobile}
              // Sits fully inside the card. The card clips its own overflow, and
              // a rounded handset sliced flat by that edge reads as a bug
              // rather than a crop — so the overlap is with the browser
              // preview, not with the card boundary.
              className="absolute bottom-8 right-4 hidden w-[4.75rem] sm:block lg:bottom-10 lg:right-6 lg:w-[5.5rem]"
            />
          )}
        </div>

        <div
          data-lead-copy
          className="relative flex flex-col justify-center p-7 lg:py-12 lg:pl-4 lg:pr-12"
        >
          {index !== undefined && (
            <span
              aria-hidden
              className="pointer-events-none absolute right-6 top-4 font-display text-[6rem] font-semibold leading-none tracking-[-0.06em] text-white/[0.03] tnum lg:text-[7.5rem]"
            >
              {pad(index)}
            </span>
          )}

          <div className="relative">
            <span className="inline-flex items-center gap-2.5 rounded-full border border-accent/25 bg-accent/[0.09] px-3 py-1 text-[0.625rem] font-medium uppercase tracking-[0.18em] text-accent">
              Lead case study
            </span>

            <div className="mt-6 flex items-center gap-3">
              <span className="text-[0.6875rem] font-medium uppercase tracking-[0.2em] text-muted">
                {project.industry}
              </span>
              <span aria-hidden className="h-px w-8 bg-line-2" />
              <span className="text-[0.6875rem] tracking-wide text-muted-2 tnum">{project.year}</span>
            </div>

            <h3 className="mt-4 font-display text-[clamp(1.875rem,3.4vw,2.75rem)] font-semibold leading-[1.02] tracking-[-0.045em] text-bone transition-colors duration-500 group-hover/card:text-accent">
              {project.title}
            </h3>

            <p className="mt-4 max-w-md text-[1.0625rem] leading-[1.6] text-muted">
              {project.excerpt}
            </p>

            {/* All three results — the strongest argument on the page */}
            <dl className="mt-8 flex flex-wrap gap-x-9 gap-y-5 border-t border-line pt-7">
              {project.metrics.map((metric) => (
                <div key={metric.label}>
                  <dd className="font-display text-[1.625rem] font-semibold leading-none tracking-[-0.04em] text-accent">
                    <CountUp value={metric.value} />
                  </dd>
                  <dt className="mt-2 text-[0.75rem] leading-tight text-muted">{metric.label}</dt>
                </div>
              ))}
            </dl>

            <div className="mt-9 flex items-center gap-4">
              <ArrowBadge />
              <span className="text-[0.9375rem] font-medium text-bone">{ctaLabel}</span>
            </div>
          </div>
        </div>
    </>
  );

  return (
    <GlassCard emphasis className="h-full">
      {isExternal ? (
        <a href={href} target="_blank" rel="noopener noreferrer" className={wideClassName}>
          {content}
        </a>
      ) : (
        <Link href={href} className={wideClassName}>
          {content}
        </Link>
      )}
    </GlassCard>
  );
}

/**
 * Portfolio card. `wide` is the lead treatment; `default` fills the grid.
 * Both share the same preview, type scale and hover language.
 */
export function ProjectCard({
  project,
  variant = 'default',
  index,
  className,
}: {
  project: Project;
  variant?: 'default' | 'wide';
  index?: number;
  className?: string;
}) {
  return (
    <div className={cn('h-full', className)}>
      {variant === 'wide' ? (
        <WideCard project={project} index={index} />
      ) : (
        <StandardCard project={project} index={index} />
      )}
    </div>
  );
}
