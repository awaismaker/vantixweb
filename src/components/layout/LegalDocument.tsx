import { Container } from '@/components/ui/Container';
import { Reveal } from '@/components/ui/Reveal';
import { PageHero } from '@/components/layout/PageHero';

export type LegalSection = { heading: string; paragraphs: string[]; list?: string[] };

/**
 * Shared shell for Privacy Policy and Terms. Content lives with each page.
 */
export function LegalDocument({
  eyebrow,
  title,
  updated,
  intro,
  sections,
}: {
  eyebrow: string;
  title: string;
  updated: string;
  intro: string;
  sections: LegalSection[];
}) {
  return (
    <>
      <PageHero eyebrow={eyebrow} title={title} description={intro} />

      <section className="pb-28 lg:pb-36">
        <Container size="narrow">
          <p className="text-[0.8125rem] text-muted-2">Last updated: {updated}</p>

          {/* Honest disclaimer: this is a starting point, not legal advice. */}
          <p className="mt-6 rounded-2xl border border-line bg-white/[0.02] p-5 text-[0.875rem] leading-relaxed text-muted">
            <strong className="font-medium text-bone">Note for the site owner:</strong> this document
            is a plain-language starting point, not legal advice. Have it reviewed against your actual
            data practices and jurisdiction — including GDPR, UK GDPR, CCPA or local equivalents —
            before you rely on it.
          </p>

          <div className="mt-12 space-y-12">
            {sections.map((section, i) => (
              <Reveal key={section.heading} delay={Math.min(i, 4) * 0.04}>
                <h2 className="font-display text-[1.375rem] font-semibold tracking-[-0.03em] text-bone">
                  {section.heading}
                </h2>
                <div className="mt-4 space-y-4">
                  {section.paragraphs.map((p) => (
                    <p key={p} className="text-[1.0625rem] leading-[1.75] text-bone/80">
                      {p}
                    </p>
                  ))}
                  {section.list && (
                    <ul className="space-y-2.5 pt-1">
                      {section.list.map((item) => (
                        <li key={item} className="flex items-start gap-3 text-[1rem] leading-relaxed text-muted">
                          <span aria-hidden className="mt-[0.55rem] size-1.5 shrink-0 rounded-full bg-accent/70" />
                          {item}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </Reveal>
            ))}
          </div>
        </Container>
      </section>
    </>
  );
}
