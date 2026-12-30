import { Mail, Phone, MapPin, Clock } from 'lucide-react';
import { createMetadata } from '@/lib/seo';
import { jsonLd, breadcrumbSchema } from '@/lib/schema';
import { site } from '@/lib/site';
import { Container } from '@/components/ui/Container';
import { Reveal } from '@/components/ui/Reveal';
import { GlassCard } from '@/components/ui/GlassCard';
import { PageHero } from '@/components/layout/PageHero';
import { ContactForm } from '@/components/forms/ContactForm';

export const metadata = createMetadata({
  title: 'Contact',
  description: `Tell us about your project and we will reply within one business day. Email ${site.email}, call ${site.phone}, or send the form — we read every enquiry ourselves.`,
  path: '/contact',
  keywords: ['contact web design agency', 'website project enquiry', 'hire web developer'],
});

const details = [
  { icon: Mail, label: 'Email', value: site.email, href: `mailto:${site.email}` },
  { icon: Phone, label: 'Phone', value: site.phone, href: `tel:${site.phoneHref}` },
  { icon: MapPin, label: 'Where we work', value: site.location },
  { icon: Clock, label: 'Response time', value: 'Within one business day' },
];

export default function ContactPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={jsonLd(
          breadcrumbSchema([
            { name: 'Home', path: '/' },
            { name: 'Contact', path: '/contact' },
          ]),
        )}
      />

      <PageHero
        eyebrow="Contact"
        title={<>Tell us what you are trying to build.</>}
        description="A few sentences about your business and what the current website is failing to do is enough to start. We read every enquiry ourselves — no chatbot, no qualification form dressed up as a conversation."
      />

      <section aria-label="Contact form" className="pb-28 lg:pb-40">
        <Container>
          <div className="grid gap-10 lg:grid-cols-[1.35fr_0.65fr] lg:gap-16">
            <Reveal>
              <GlassCard spotlight={false} glow={false} className="p-8 sm:p-10">
                <ContactForm />
              </GlassCard>
            </Reveal>

            <Reveal delay={0.1}>
              <div className="space-y-8 lg:sticky lg:top-32">
                <dl className="space-y-7">
                  {details.map((detail) => {
                    const Icon = detail.icon;
                    return (
                      <div key={detail.label} className="flex gap-4">
                        <span className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-xl border border-line bg-white/[0.03] text-accent">
                          <Icon aria-hidden className="size-4" />
                        </span>
                        <div>
                          <dt className="text-[0.6875rem] uppercase tracking-[0.2em] text-muted-2">
                            {detail.label}
                          </dt>
                          <dd className="mt-1.5 text-[0.9375rem] leading-relaxed text-bone/90">
                            {detail.href ? (
                              <a
                                href={detail.href}
                                className="underline decoration-line-2 underline-offset-4 transition-colors hover:text-accent hover:decoration-accent"
                              >
                                {detail.value}
                              </a>
                            ) : (
                              detail.value
                            )}
                          </dd>
                        </div>
                      </div>
                    );
                  })}
                </dl>
              </div>
            </Reveal>
          </div>
        </Container>
      </section>
    </>
  );
}
