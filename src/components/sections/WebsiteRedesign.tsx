'use client';

import { Palette, MousePointerClick, Smartphone, LayoutTemplate, Type, TrendingUp, Sparkles, Maximize2 } from 'lucide-react';
import { redesignPackages } from '@/data/pricing';
import { Container } from '@/components/ui/Container';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { Reveal } from '@/components/ui/Reveal';
import { PricingCard } from '@/components/ui/PricingCard';
import { Button, ArrowBadge } from '@/components/ui/Button';
import { useChatWidget } from '@/components/chat/ChatWidgetContext';

/** What a redesign actually touches — same "icon badge + label" shape as Investment.tsx's universal-inclusions band, reused so this reads as one family of "attribute lists" rather than a new pattern. */
const transforms = [
  { icon: Palette, label: 'Visual design' },
  { icon: MousePointerClick, label: 'UX' },
  { icon: Smartphone, label: 'Mobile experience' },
  { icon: LayoutTemplate, label: 'Page structure' },
  { icon: Type, label: 'Typography' },
  { icon: TrendingUp, label: 'Conversion flow' },
  { icon: Sparkles, label: 'Interactions & animations' },
  { icon: Maximize2, label: 'Responsive implementation' },
];

/**
 * The second major Vantage service, shown in full: not just a card among
 * five (see the "Website Redesign" entry in src/data/services.ts) but its
 * own showcase — the transformation narrative, what changes, and what it
 * costs. Sits right after `<Services />` on the homepage, which is where
 * that promise is first made; this is where it's made good on.
 */
export function WebsiteRedesign() {
  const { startProject } = useChatWidget();

  return (
    <section id="redesign" aria-labelledby="redesign-heading" className="relative py-28 lg:py-40">
      <Container>
        <SectionHeader
          eyebrow="Website redesign"
          title={<span id="redesign-heading">Transform the website you already have.</span>}
          description="Your business has evolved. Your website should too."
          align="center"
          className="mx-auto"
        />

        {/* ---- Transformation visual ----
             Existing website -> Vantage -> modern digital experience, told
             through the same surfaces as everywhere else on the site: a
             muted, generic frame on the left; on the right, the exact accent
             gradient and capline used on the highlighted pricing tier below,
             so "after" reads as recognisably Vantage rather than a stock
             glow-up graphic. */}
        <Reveal delay={0.1} scale={0.985}>
          <div className="mt-16 grid items-center gap-6 lg:grid-cols-[1fr_auto_1fr]">
            <div className="rounded-[1.5rem] border border-line bg-ink-2/60 p-6">
              <p className="text-[0.6875rem] font-medium uppercase tracking-[0.2em] text-muted-2">
                Existing website
              </p>
              <div className="mt-4 space-y-3 rounded-xl border border-line bg-ink p-5">
                <div className="flex gap-1.5" aria-hidden>
                  <span className="size-2 rounded-full bg-white/15" />
                  <span className="size-2 rounded-full bg-white/15" />
                  <span className="size-2 rounded-full bg-white/15" />
                </div>
                <div className="mt-3 h-2 w-2/3 rounded-full bg-white/10" />
                <div className="h-2 w-1/2 rounded-full bg-white/10" />
                <div className="mt-4 h-16 rounded-lg bg-white/[0.04]" />
                <div className="h-2 w-full rounded-full bg-white/10" />
                <div className="h-2 w-4/5 rounded-full bg-white/10" />
              </div>
            </div>

            <div className="flex items-center justify-center gap-2 lg:flex-col">
              <span aria-hidden className="h-px w-10 bg-line-2 lg:h-10 lg:w-px" />
              <ArrowBadge className="rotate-90 lg:rotate-0" />
              <span aria-hidden className="h-px w-10 bg-line-2 lg:h-10 lg:w-px" />
            </div>

            <div className="relative overflow-hidden rounded-[1.5rem] border border-accent/35 bg-[linear-gradient(158deg,rgba(255,255,255,0.075)_0%,rgba(255,255,255,0.026)_38%,rgba(255,255,255,0.008)_100%)] p-6 shadow-card">
              <span
                aria-hidden
                className="absolute inset-x-0 top-0 h-[2px] bg-[linear-gradient(to_right,transparent,#FE7743,transparent)]"
              />
              <p className="text-[0.6875rem] font-medium uppercase tracking-[0.2em] text-accent">
                Vantage redesign
              </p>
              <div className="mt-4 space-y-3 rounded-xl border border-line-2 bg-ink p-5">
                <div className="flex gap-1.5" aria-hidden>
                  <span className="size-2 rounded-full bg-accent" />
                  <span className="size-2 rounded-full bg-white/20" />
                  <span className="size-2 rounded-full bg-white/20" />
                </div>
                <div className="mt-3 h-2.5 w-2/3 rounded-full bg-bone/80" />
                <div className="h-2 w-1/3 rounded-full bg-accent/70" />
                <div className="mt-4 h-16 rounded-lg bg-[linear-gradient(135deg,rgba(254,119,67,0.25),rgba(254,119,67,0.05))]" />
                <div className="h-8 w-28 rounded-full bg-[linear-gradient(180deg,#FF9764_0%,#FE7743_46%,#EE6531_100%)]" />
              </div>
            </div>
          </div>
        </Reveal>

        {/* ---- What we transform ---- */}
        <Reveal delay={0.14}>
          <div className="edge-light mt-14 overflow-hidden rounded-[1.5rem] border border-line bg-[linear-gradient(to_bottom,rgba(255,255,255,0.045),rgba(255,255,255,0.012))] shadow-card">
            <p className="border-b border-line px-6 py-4 text-center text-[0.6875rem] font-medium uppercase tracking-[0.22em] text-accent">
              What gets transformed
            </p>
            <dl className="grid gap-px bg-line sm:grid-cols-2 lg:grid-cols-4">
              {transforms.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.label}
                    className="flex items-center gap-3.5 bg-[linear-gradient(to_bottom,#131a29,#0f1420)] px-6 py-5"
                  >
                    <span className="grid size-9 shrink-0 place-items-center rounded-xl border border-accent/20 bg-accent/[0.08] text-accent">
                      <Icon aria-hidden className="size-4" />
                    </span>
                    <dt className="min-w-0 text-[0.875rem] font-medium text-bone">{item.label}</dt>
                  </div>
                );
              })}
            </dl>
          </div>
        </Reveal>

        {/* ---- Redesign packages ---- */}
        <ul className="mt-20 grid items-start gap-6 lg:grid-cols-3">
          {redesignPackages.map((pkg, i) => (
            <Reveal as="li" key={pkg.id} delay={i * 0.12} scale={0.985} className="h-full">
              <PricingCard pkg={pkg} index={i} onStart={startProject} ctaLabel="Start a Redesign" />
            </Reveal>
          ))}
        </ul>

        {/* ---- Closing CTA ---- */}
        <Reveal delay={0.1}>
          <div className="mt-16 text-center">
            <h3 className="font-display text-[clamp(1.5rem,3vw,2rem)] font-semibold tracking-[-0.03em] text-bone">
              Ready to rethink your website?
            </h3>
            <Button type="button" size="lg" withArrow onClick={startProject} className="mt-7">
              Start a Redesign
            </Button>
          </div>
        </Reveal>
      </Container>
    </section>
  );
}
