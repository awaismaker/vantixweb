import { Check } from 'lucide-react';
import { createMetadata } from '@/lib/seo';
import { jsonLd, breadcrumbSchema } from '@/lib/schema';
import { services } from '@/data/services';
import { carePlans } from '@/data/pricing';
import { pad } from '@/lib/utils';
import { Container } from '@/components/ui/Container';
import { Reveal } from '@/components/ui/Reveal';
import { ButtonLink } from '@/components/ui/Button';
import { GlassCard } from '@/components/ui/GlassCard';
import { PageHero } from '@/components/layout/PageHero';
import { Process } from '@/components/sections/Process';
import { FinalCta } from '@/components/sections/FinalCta';

export const metadata = createMetadata({
  title: 'Services',
  description:
    'Custom web design, Next.js development, website redesign, SEO optimisation and ongoing care — five services covering everything a business website needs to compete.',
  path: '/services',
  keywords: [
    'custom web design service',
    'Next.js development agency',
    'website redesign service',
    'SEO optimisation',
    'website maintenance plan',
  ],
});

export default function ServicesPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={jsonLd(
          breadcrumbSchema([
            { name: 'Home', path: '/' },
            { name: 'Services', path: '/services' },
          ]),
        )}
      />

      <PageHero
        eyebrow="Services"
        title={<>Everything a website needs to compete.</>}
        description="Five services, one standard. Most clients start with a full custom build; some come to us with a site that is nearly right and need the parts costing them customers replaced."
      >
        <div className="flex flex-wrap gap-3">
          <ButtonLink href="/investment" size="lg" withArrow>
            See pricing
          </ButtonLink>
        </div>
      </PageHero>

      {/* ---- Detailed services ---- */}
      <section aria-label="Service detail" className="py-20 lg:py-28">
        <Container>
          <ul className="divide-y divide-line border-y border-line">
            {services.map((service, i) => {
              const Icon = service.icon;
              return (
                <Reveal as="li" key={service.id} delay={0.04}>
                  <div id={service.id} className="grid scroll-mt-32 gap-10 py-14 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16">
                    <div>
                      <div className="flex items-center gap-4">
                        <span className="grid size-12 place-items-center rounded-2xl border border-accent/25 bg-accent/10 text-accent">
                          <Icon aria-hidden className="size-5" />
                        </span>
                        <span className="font-mono text-[0.6875rem] tracking-[0.2em] text-muted-2">
                          {pad(i + 1)} / {pad(services.length)}
                        </span>
                      </div>
                      <h2 className="mt-6 font-display text-[clamp(1.75rem,3.4vw,2.5rem)] font-semibold tracking-[-0.04em] text-bone">
                        {service.title}
                      </h2>
                      <p className="mt-4 max-w-md text-lg leading-relaxed text-muted">{service.summary}</p>
                    </div>

                    <div className="lg:pt-2">
                      <p className="text-[1.0625rem] leading-relaxed text-bone/85">{service.detail}</p>
                      <h3 className="mt-9 text-[0.6875rem] font-medium uppercase tracking-[0.2em] text-muted-2">
                        What you get
                      </h3>
                      <ul className="mt-5 grid gap-3 sm:grid-cols-2">
                        {service.deliverables.map((d) => (
                          <li key={d} className="flex items-start gap-2.5 text-[0.9375rem] text-bone/85">
                            <Check aria-hidden className="mt-1 size-3.5 shrink-0 text-accent" />
                            {d}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </Reveal>
              );
            })}
          </ul>
        </Container>
      </section>

      {/* ---- Care plans ---- */}
      <section aria-labelledby="care-heading" className="pb-28 lg:pb-36">
        <Container>
          <Reveal className="max-w-2xl">
            <h2
              id="care-heading"
              className="font-display text-[clamp(1.75rem,3.4vw,2.5rem)] font-semibold tracking-[-0.04em] text-sheen"
            >
              Ongoing care plans
            </h2>
            <p className="mt-4 text-lg leading-relaxed text-muted">
              Optional after launch. Your first year of hosting is already included with every
              package.
            </p>
          </Reveal>

          <ul className="mt-12 grid gap-6 sm:grid-cols-2">
            {carePlans.map((plan, i) => (
              <Reveal as="li" key={plan.name} delay={i * 0.08}>
                <GlassCard className="h-full">
                  <div className="p-8">
                    <div className="flex items-baseline justify-between gap-4">
                      <h3 className="font-display text-[1.25rem] font-semibold tracking-[-0.03em] text-bone">
                        {plan.name}
                      </h3>
                      <span className="font-display text-lg font-semibold tracking-[-0.02em] text-accent">
                        {plan.price}
                      </span>
                    </div>
                    <ul className="mt-6 space-y-2.5">
                      {plan.items.map((item) => (
                        <li key={item} className="flex items-start gap-2.5 text-[0.9375rem] text-muted">
                          <Check aria-hidden className="mt-1 size-3.5 shrink-0 text-accent/70" />
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                </GlassCard>
              </Reveal>
            ))}
          </ul>
        </Container>
      </section>

      <Process />
      <FinalCta />
    </>
  );
}
