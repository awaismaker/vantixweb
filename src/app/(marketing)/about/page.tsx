import { createMetadata } from '@/lib/seo';
import { jsonLd, breadcrumbSchema } from '@/lib/schema';
import { site } from '@/lib/site';
import { Container } from '@/components/ui/Container';
import { Reveal } from '@/components/ui/Reveal';
import { GlassCard } from '@/components/ui/GlassCard';
import { PageHero } from '@/components/layout/PageHero';
import { TrustedBy } from '@/components/sections/TrustedBy';
import { FinalCta } from '@/components/sections/FinalCta';

export const metadata = createMetadata({
  title: 'About',
  description: `${site.name} is a small web design and development studio. We build premium, fast, accessible websites for businesses where the site has to compete — and we tell you honestly when you do not need us yet.`,
  path: '/about',
  keywords: ['about web design studio', 'web development team', 'boutique web agency'],
});

const principles = [
  {
    title: 'Say the honest thing',
    body: 'If a template will serve you better than a custom build right now, we will say so. Winning a project we should not have taken costs us more than losing it.',
  },
  {
    title: 'Design is a business tool',
    body: 'Beauty is not the goal — it is the mechanism. A site should make a serious price feel reasonable and a decision feel easy.',
  },
  {
    title: 'Own your website',
    body: 'You get clean code, your own domain and hosting accounts, and no dependency on us. Staying should be a choice, not a lock-in.',
  },
  {
    title: 'Small on purpose',
    body: 'The people who design your site are the people who build it and the people you speak to. No account layer, no handoffs, no telephone game.',
  },
];

const numbers = [
  { value: '40+', label: 'Websites shipped' },
  { value: '2019', label: 'Studio founded' },
  { value: '95+', label: 'Lighthouse standard' },
  { value: '4–6 wks', label: 'Typical timeline' },
];

export default function AboutPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={jsonLd(
          breadcrumbSchema([
            { name: 'Home', path: '/' },
            { name: 'About', path: '/about' },
          ]),
        )}
      />

      <PageHero
        eyebrow="About the studio"
        title={
          <>
            A small studio for businesses that need the website to work.
          </>
        }
        description={`${site.name} designs and builds custom websites for companies where the site is doing real commercial work — taking bookings, generating leads, closing deals. We are deliberately small, we do the work ourselves, and we would rather turn down a project than take one we cannot make pay for itself.`}
      />

      {/* ---- Numbers ---- */}
      <section aria-label="Studio at a glance" className="py-16 lg:py-20">
        <Container>
          <dl className="grid gap-10 border-y border-line py-12 sm:grid-cols-2 lg:grid-cols-4">
            {numbers.map((n, i) => (
              <Reveal key={n.label} delay={i * 0.07}>
                <dd className="font-display text-[clamp(2.25rem,4vw,3rem)] font-semibold leading-none tracking-[-0.05em] text-bone">
                  {n.value}
                </dd>
                <dt className="mt-3 text-[0.9375rem] text-muted">{n.label}</dt>
              </Reveal>
            ))}
          </dl>
        </Container>
      </section>

      {/* ---- Story ---- */}
      <section aria-labelledby="story-heading" className="pb-24 lg:pb-32">
        <Container>
          <div className="grid gap-12 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20">
            <Reveal>
              <h2
                id="story-heading"
                className="font-display text-[clamp(1.875rem,3.6vw,2.75rem)] font-semibold leading-[1.05] tracking-[-0.04em] text-sheen lg:sticky lg:top-32"
              >
                Why we started, and what changed.
              </h2>
            </Reveal>

            <Reveal delay={0.08} className="max-w-2xl space-y-6 text-[1.0625rem] leading-relaxed text-bone/85">
              <p>
                The studio began in {site.founded} after years of watching capable businesses lose
                customers to competitors with worse products and better websites. The pattern was
                always the same: a template chosen in a hurry, a page that took five seconds to load
                on a phone, and a contact form nobody could find.
              </p>
              <p>
                What changed since then is not our taste — it is our sequence. We no longer start
                with design. We start with the arithmetic: what a customer is worth, where they come
                from, and what is currently stopping them. Design decisions get much easier once
                everyone agrees on that.
              </p>
              <p>
                Today we work with dental groups, design studios, contractors, e-commerce brands,
                advisory firms and technology companies. Different industries, same requirement — the
                website has to be the best salesperson in the business, working every hour without
                being managed.
              </p>
              <p className="text-muted">
                We are remote, and we work with clients across North America and Europe
                asynchronously: a shared project space, recorded updates, and calls scheduled in your
                window rather than ours.
              </p>
            </Reveal>
          </div>
        </Container>
      </section>

      {/* ---- Principles ---- */}
      <section aria-labelledby="principles-heading" className="border-t border-line py-24 lg:py-32">
        <Container>
          <Reveal>
            <h2
              id="principles-heading"
              className="max-w-2xl font-display text-[clamp(1.875rem,3.6vw,2.75rem)] font-semibold leading-[1.05] tracking-[-0.04em] text-sheen"
            >
              Four things we will not compromise on.
            </h2>
          </Reveal>

          <ul className="mt-14 grid gap-5 sm:grid-cols-2">
            {principles.map((p, i) => (
              <Reveal as="li" key={p.title} delay={i * 0.08} className="h-full">
                <GlassCard className="h-full">
                  <div className="p-8">
                    <h3 className="font-display text-[1.25rem] font-semibold tracking-[-0.03em] text-bone">
                      {p.title}
                    </h3>
                    <p className="mt-3.5 text-[0.9375rem] leading-relaxed text-muted">{p.body}</p>
                  </div>
                </GlassCard>
              </Reveal>
            ))}
          </ul>
        </Container>
      </section>

      <TrustedBy />
      <FinalCta />
    </>
  );
}
