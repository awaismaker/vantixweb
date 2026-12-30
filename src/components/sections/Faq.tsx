import { faqs } from '@/data/faq';
import { Container } from '@/components/ui/Container';
import { Eyebrow } from '@/components/ui/SectionHeader';
import { Reveal } from '@/components/ui/Reveal';
import { Accordion } from '@/components/ui/Accordion';
import { ButtonLink } from '@/components/ui/Button';
import { site } from '@/lib/site';

/** SECTION 10 — FAQ. Two columns: a sticky heading and the accordion. */
export function Faq({ items = faqs }: { items?: typeof faqs }) {
  return (
    <section
      id="faq"
      aria-labelledby="faq-heading"
      className="relative border-t border-line py-28 lg:py-40"
    >
      <Container>
        <div className="grid gap-14 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20">
          <div className="lg:sticky lg:top-32 lg:self-start">
            <Reveal>
              <span className="flex items-center gap-4">
                <span className="font-mono text-[0.6875rem] tracking-[0.18em] text-accent/70 tnum">07</span>
                <Eyebrow>Questions</Eyebrow>
              </span>
            </Reveal>
            <Reveal delay={0.06}>
              <h2
                id="faq-heading"
                className="mt-6 text-balance-tight font-display text-[clamp(2rem,4vw,3.25rem)] font-semibold leading-[0.98] text-sheen"
              >
                Everything you would ask on the call.
              </h2>
            </Reveal>
            <Reveal delay={0.12}>
              <p className="mt-6 max-w-sm text-[1.0625rem] leading-[1.65] text-muted sm:text-[1.1875rem]">
                Still unsure about something? Ask us directly — we will give you a straight answer,
                including when the answer is that you do not need us yet.
              </p>
            </Reveal>
            <Reveal delay={0.18}>
              <div className="mt-8 flex flex-wrap gap-3">
                <ButtonLink href="/contact" variant="secondary" withArrow>
                  Ask a question
                </ButtonLink>
                <ButtonLink href={`mailto:${site.email}`} variant="ghost">
                  {site.email}
                </ButtonLink>
              </div>
            </Reveal>
          </div>

          <Reveal delay={0.1}>
            <Accordion items={items} />
          </Reveal>
        </div>
      </Container>
    </section>
  );
}
