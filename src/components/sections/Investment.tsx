'use client';

import { Info } from 'lucide-react';
import { plans } from '@/data/plans';
import { redesignPackages, addOns } from '@/data/pricing';
import { cn, pad } from '@/lib/utils';
import { Container } from '@/components/ui/Container';
import { SectionHeader, Eyebrow } from '@/components/ui/SectionHeader';
import { Reveal } from '@/components/ui/Reveal';
import { PlanCard } from '@/components/ui/PlanCard';
import { PricingCard } from '@/components/ui/PricingCard';
import { GaugePanel, VitalsPanel } from '@/components/ui/UiPanels';
import { useChatWidget } from '@/components/chat/ChatWidgetContext';

/**
 * SECTION 9 — Website Investment. Four unified plans (website build +
 * hosting/domain, priced in PKR), add-ons — and, when `showRedesign` is
 * set, a second pricing group for redesigning an existing site.
 * `showRedesign` defaults to false so the homepage's embed of this section
 * (which has its own dedicated redesign showcase elsewhere on the page —
 * see `WebsiteRedesign.tsx`) renders exactly as it always has; only the
 * dedicated `/investment` page opts in, where "build" and "redesign" need
 * to sit side by side.
 */
export function Investment({
  showHeader = true,
  showRedesign = false,
}: {
  showHeader?: boolean;
  showRedesign?: boolean;
}) {
  const { startProject } = useChatWidget();

  return (
    <section id="investment" aria-labelledby="investment-heading" className="relative py-28 lg:py-40">
      <Container>
        {showHeader && (
          <SectionHeader
            index="06"
            eyebrow="Website investment"
            title={<span id="investment-heading">Clear pricing, before you ask for it.</span>}
            description="Every package is a fixed starting price for a defined scope. You will have a firm number before any work begins."
            align="center"
            className="mx-auto"
          />
        )}

        {/* ---- "Build" group label ----
             Only rendered alongside the redesign group below (see
             `showRedesign`) — on its own, on the homepage embed, the section
             is unambiguously about one thing and this label would be noise. */}
        {showRedesign && (
          <Reveal delay={0.04}>
            <div className="mt-14 flex justify-center">
              <Eyebrow rule={false}>Build from scratch</Eyebrow>
            </div>
          </Reveal>
        )}

        {/* ---- Plans ---- */}
        <ul className={cn('grid items-start gap-6 sm:grid-cols-2 lg:grid-cols-4', showRedesign ? 'mt-8' : 'mt-14')}>
          {plans.map((plan, i) => (
            <Reveal as="li" key={plan.id} delay={i * 0.1} scale={0.985} className="h-full">
              <PlanCard plan={plan} index={i} onStart={startProject} />
            </Reveal>
          ))}
        </ul>

        {/* ---- The standard every package is held to ----
             Placed immediately after the prices, where the visitor is deciding
             whether the number is justified.

             Deliberately NOT a revenue or ROI chart. Illustrating a price with
             invented earnings curves is the oldest trick in agency marketing
             and it is a lie dressed as a graphic. This shows the one number we
             actually commit to and can be held to after launch. */}
        <Reveal delay={0.06}>
          <div className="edge-light mt-6 grid items-center gap-8 rounded-[1.5rem] border border-line bg-[linear-gradient(to_bottom,rgba(255,255,255,0.04),rgba(255,255,255,0.01))] p-7 shadow-card lg:grid-cols-[auto_1fr_auto] lg:gap-12 lg:p-8">
            <GaugePanel score={98} label="Typical Lighthouse performance at launch" />

            <div className="max-w-md">
              <h3 className="font-display text-[1.25rem] font-semibold tracking-[-0.03em] text-bone">
                Every package is built to the same technical standard.
              </h3>
              <p className="mt-2.5 text-[0.9375rem] leading-[1.6] text-muted">
                The price changes the scope, never the engineering. A Starter site is held to the
                same performance budget, accessibility bar and search fundamentals as a Premium
                build.
              </p>
            </div>

            <VitalsPanel className="w-full lg:w-[15rem]" />
          </div>
        </Reveal>

        {/* ---- Optional custom features ---- */}
        <div className="mt-24 lg:mt-32">
          <div className="grid gap-8 lg:grid-cols-[0.85fr_1.15fr] lg:items-end">
            <Reveal>
              <h3 className="font-display text-[clamp(1.75rem,3.2vw,2.5rem)] font-semibold leading-[1.05] tracking-[-0.04em] text-sheen">
                Optional custom features
              </h3>
            </Reveal>
            <Reveal delay={0.06}>
              <p className="text-[1.0625rem] leading-[1.65] text-muted lg:pb-1">
                Anything your business runs on can be built into the site. These are the requests we
                see most often.
              </p>
            </Reveal>
          </div>

          <ul className="mt-12 grid gap-px overflow-hidden rounded-[1.5rem] border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
            {addOns.map((addOn, i) => (
              <Reveal as="li" key={addOn.name} delay={i * 0.05}>
                {/* Hairline-separated tiles rather than six floating cards —
                    fewer competing borders, and it reads as one considered
                    matrix instead of a scatter of boxes. */}
                <div className="group/tile h-full bg-ink-2/80 p-7 transition-colors duration-500 hover:bg-white/[0.035]">
                  <span className="font-mono text-[0.6875rem] tracking-[0.18em] text-accent/60 tnum">
                    {pad(i + 1)}
                  </span>
                  <h4 className="mt-4 font-display text-[1.0625rem] font-semibold tracking-[-0.02em] text-bone">
                    {addOn.name}
                  </h4>
                  <p className="mt-2.5 text-[0.9375rem] leading-[1.6] text-muted">
                    {addOn.description}
                  </p>
                </div>
              </Reveal>
            ))}
          </ul>

          <Reveal delay={0.1}>
            <p className="edge-light mt-8 flex items-start gap-3.5 rounded-[1.25rem] border border-accent/25 bg-[linear-gradient(to_bottom,rgba(254,119,67,0.1),rgba(254,119,67,0.04))] p-6 text-[0.9375rem] leading-[1.65] text-bone/90 sm:items-center">
              <Info aria-hidden className="mt-0.5 size-4 shrink-0 text-accent sm:mt-0" />
              <span>
                Custom functionality is quoted separately based on project scope. We scope it
                properly and give you a fixed price before any work begins — never open-ended hourly
                billing.
              </span>
            </p>
          </Reveal>
        </div>

        {/* ---- Redesign group ----
             The second way to work with Vantage: transforming a site that
             already exists, rather than building one from scratch above.
             Same section, same visual language, its own package group —
             deliberately not a second full section (no universal-inclusions
             band, no add-ons repeat) so "build" and "redesign" read as two
             clear options within one pricing page, not two competing pages. */}
        {showRedesign && (
          <div className="mt-24 lg:mt-32">
            <div className="flex justify-center">
              <Eyebrow rule={false}>Redesign</Eyebrow>
            </div>

            <SectionHeader
              title={<span id="redesign-heading">Already have a website? We can transform it.</span>}
              description="We redesign existing websites into modern, high-performance digital experiences without losing what makes your business unique."
              align="center"
              className="mx-auto mt-6"
            />

            <ul className="mt-14 grid items-start gap-6 lg:grid-cols-3">
              {redesignPackages.map((pkg, i) => (
                <Reveal as="li" key={pkg.id} delay={i * 0.12} scale={0.985} className="h-full">
                  <PricingCard pkg={pkg} index={i} onStart={startProject} ctaLabel="Start a Redesign" />
                </Reveal>
              ))}
            </ul>
          </div>
        )}
      </Container>
    </section>
  );
}
