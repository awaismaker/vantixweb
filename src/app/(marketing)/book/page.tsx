import { createMetadata } from '@/lib/seo';
import { jsonLd, breadcrumbSchema } from '@/lib/schema';
import { site } from '@/lib/site';
import { Container } from '@/components/ui/Container';
import { Reveal } from '@/components/ui/Reveal';
import { GlassCard } from '@/components/ui/GlassCard';
import { PageHero } from '@/components/layout/PageHero';
import { BookingForm } from '@/components/forms/BookingForm';

export const metadata = createMetadata({
  title: 'Book a Discovery Call',
  description:
    'Book a free 30-minute discovery call. We will review your current site, tell you what we would change, and give you a realistic price range — with no obligation.',
  path: '/book',
  keywords: ['book web design consultation', 'free website discovery call', 'website strategy call'],
});

const agenda = [
  {
    time: '0–5 min',
    title: 'Your business',
    body: 'What you sell, who buys it, and what a good month looks like.',
  },
  {
    time: '5–15 min',
    title: 'Your current site',
    body: 'We share our screen and walk through what is working and what is quietly costing you customers.',
  },
  {
    time: '15–25 min',
    title: 'What we would do',
    body: 'A concrete recommendation: scope, approach, and the parts we would prioritise first.',
  },
  {
    time: '25–30 min',
    title: 'Numbers and timing',
    body: 'A realistic price range and timeline. If a smaller package or another route suits you better, we will say so.',
  },
];

export default function BookPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={jsonLd(
          breadcrumbSchema([
            { name: 'Home', path: '/' },
            { name: 'Book a Discovery Call', path: '/book' },
          ]),
        )}
      />

      <PageHero
        eyebrow="Discovery call"
        title={<>Thirty minutes, and you will know exactly where you stand.</>}
        description="No slide deck and no sales script. We look at your site together, tell you what we would change and what it would cost, and you decide afterwards — including deciding against us."
      />

      <section aria-label="Booking" className="pb-28 lg:pb-40">
        <Container>
          <div className="grid gap-10 lg:grid-cols-[0.7fr_1.3fr] lg:gap-16">
            {/* ---- Agenda ---- */}
            <Reveal>
              <div className="lg:sticky lg:top-32">
                <h2 className="text-[0.6875rem] font-medium uppercase tracking-[0.22em] text-muted-2">
                  What we cover
                </h2>
                <ol className="mt-7 space-y-7">
                  {agenda.map((item) => (
                    <li key={item.title} className="relative border-l border-line pl-6">
                      <span aria-hidden className="absolute -left-[3px] top-1.5 size-[5px] rounded-full bg-accent" />
                      <span className="font-mono text-[0.6875rem] tracking-[0.16em] text-accent">
                        {item.time}
                      </span>
                      <h3 className="mt-1.5 font-display text-[1.0625rem] font-semibold tracking-[-0.02em] text-bone">
                        {item.title}
                      </h3>
                      <p className="mt-1.5 text-[0.9375rem] leading-relaxed text-muted">{item.body}</p>
                    </li>
                  ))}
                </ol>

                <p className="mt-9 border-t border-line pt-6 text-[0.875rem] leading-relaxed text-muted-2">
                  Prefer email or phone? Write to{' '}
                  <a
                    href={`mailto:${site.email}`}
                    className="text-muted underline decoration-line-2 underline-offset-4 transition-colors hover:text-accent hover:decoration-accent"
                  >
                    {site.email}
                  </a>{' '}
                  or call{' '}
                  <a
                    href={`tel:${site.phoneHref}`}
                    className="text-muted underline decoration-line-2 underline-offset-4 transition-colors hover:text-accent hover:decoration-accent"
                  >
                    {site.phone}
                  </a>{' '}
                  and we will reply within one business day.
                </p>
              </div>
            </Reveal>

            {/* ---- Form ---- */}
            <Reveal delay={0.08}>
              <GlassCard spotlight={false} glow={false} className="p-8 sm:p-10">
                <h2 className="font-display text-[1.5rem] font-semibold tracking-[-0.03em] text-bone">
                  Request a time
                </h2>
                <p className="mt-2.5 text-[0.9375rem] leading-relaxed text-muted">
                  Tell us when suits you and we will confirm by email, with a short agenda attached.
                </p>
                <div className="mt-8">
                  <BookingForm />
                </div>
              </GlassCard>
            </Reveal>
          </div>
        </Container>
      </section>
    </>
  );
}
