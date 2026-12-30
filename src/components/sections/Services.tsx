import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { services } from '@/data/services';
import { cn, pad } from '@/lib/utils';
import { Container } from '@/components/ui/Container';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { Reveal } from '@/components/ui/Reveal';
import { GlassCard } from '@/components/ui/GlassCard';
import { CodePanel, DesignSystemPanel } from '@/components/ui/UiPanels';

/**
 * SECTION 5 — Services. Calm section: fade on entry, then all the character
 * lives in the hover state.
 *
 * The 3/3 + 2/2/2 span pattern is intentional — two wide cards over three
 * narrow ones breaks the grid rhythm and gives the row a designed silhouette.
 */
export function Services() {
  return (
    <section id="services" aria-labelledby="services-heading" className="relative py-28 lg:py-40">
      <Container>
        <SectionHeader
          index="03"
          eyebrow="What we do"
          title={<span id="services-heading">Five ways we make a website earn its keep.</span>}
          description="Most clients start with a full build. Some arrive with a site that is nearly right and need the parts that are costing them customers replaced."
        />

        <ul className="mt-16 grid gap-5 lg:mt-24 lg:grid-cols-6">
          {services.map((service, i) => {
            const Icon = service.icon;
            const isWide = i < 2;
            const span = isWide ? 'lg:col-span-3' : 'lg:col-span-2';

            return (
              <Reveal as="li" key={service.id} delay={i * 0.08} scale={0.985} className={span}>
                <GlassCard className="h-full" emphasis={i < 2}>
                  <Link
                    id={service.id}
                    href={`/services#${service.id}`}
                    className="relative flex h-full scroll-mt-32 flex-col p-8 sm:p-9"
                  >
                    {/* Ghost numeral for depth, and an accent wash that rises
                        from the bottom edge on hover. */}
                    <span
                      aria-hidden
                      className="pointer-events-none absolute -top-2 right-5 font-display text-[4rem] font-semibold leading-none tracking-[-0.06em] text-white/[0.032] tnum"
                    >
                      {pad(i + 1)}
                    </span>
                    <span
                      aria-hidden
                      className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-[linear-gradient(to_top,rgba(254,119,67,0.09),transparent)] opacity-0 transition-opacity duration-700 group-hover/card:opacity-100"
                    />

                    <span className="relative grid size-[3.25rem] place-items-center rounded-2xl border border-line bg-[linear-gradient(150deg,rgba(255,255,255,0.075),rgba(255,255,255,0.02))] text-accent shadow-[inset_0_1px_0_0_rgba(255,255,255,0.12)] transition-[background-color,border-color,transform] duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/card:-translate-y-0.5 group-hover/card:border-accent/35 group-hover/card:bg-accent/12">
                      <Icon className="size-5" aria-hidden />
                    </span>

                    {/* Only the two wide cards carry a product surface, and it
                        bleeds off the corner rather than sitting in a slot —
                        a partial view reads as a window into real work, where a
                        fully-contained thumbnail reads as an illustration.
                        The other three stay clean; five would be clutter. */}
                    {i < 2 && (
                      <div className="pointer-events-none absolute -bottom-7 -right-9 hidden w-[15.5rem] rotate-[-3deg] opacity-95 transition-transform duration-[900ms] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/card:-translate-y-1.5 group-hover/card:rotate-[-1.5deg] sm:block">
                        {i === 0 ? <DesignSystemPanel /> : <CodePanel />}
                      </div>
                    )}

                    <h3
                      className={cn(
                        'relative mt-8 font-display text-[1.4375rem] font-semibold leading-[1.15] tracking-[-0.035em] text-bone transition-colors duration-500 group-hover/card:text-accent',
                        isWide && 'sm:max-w-[60%]',
                      )}
                    >
                      {service.title}
                    </h3>
                    <p
                      className={cn(
                        'relative mt-3.5 flex-1 text-[0.9375rem] leading-[1.62] text-muted',
                        isWide && 'sm:max-w-[58%]',
                      )}
                    >
                      {service.summary}
                    </p>

                    <span className="relative mt-8 flex items-center justify-between gap-4 border-t border-line pt-5">
                      <span className="text-[0.8125rem] text-muted-2">
                        {service.deliverables.length} deliverables
                      </span>
                      <span className="inline-flex items-center gap-1.5 text-[0.875rem] font-medium text-bone transition-colors duration-500 group-hover/card:text-accent">
                        Explore
                        <ArrowUpRight
                          aria-hidden
                          className="size-3.5 transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/card:translate-x-0.5 group-hover/card:-translate-y-0.5"
                        />
                      </span>
                    </span>
                  </Link>
                </GlassCard>
              </Reveal>
            );
          })}
        </ul>
      </Container>
    </section>
  );
}
