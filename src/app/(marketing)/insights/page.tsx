import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { createMetadata } from '@/lib/seo';
import { jsonLd, breadcrumbSchema } from '@/lib/schema';
import { insights } from '@/data/insights';
import { Container } from '@/components/ui/Container';
import { Reveal } from '@/components/ui/Reveal';
import { PageHero } from '@/components/layout/PageHero';
import { FinalCta } from '@/components/sections/FinalCta';

export const metadata = createMetadata({
  title: 'Insights',
  description:
    'Practical writing on what websites cost, why speed decides conversion, how to redesign without losing rankings, and what a homepage has to do in the first eight seconds.',
  path: '/insights',
  keywords: ['web design blog', 'website performance', 'SEO redesign guide', 'website cost guide'],
});

const dateFormatter = new Intl.DateTimeFormat('en-US', {
  year: 'numeric',
  month: 'long',
  day: 'numeric',
  timeZone: 'UTC',
});

export default function InsightsPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={jsonLd(
          breadcrumbSchema([
            { name: 'Home', path: '/' },
            { name: 'Insights', path: '/insights' },
          ]),
        )}
      />

      <PageHero
        eyebrow="Insights"
        title={<>Plain answers to expensive questions.</>}
        description="No growth-hacking listicles. Just the things we end up explaining on discovery calls, written down once so you can read them before we speak."
      />

      <section aria-label="Articles" className="pb-28 lg:pb-40">
        <Container>
          <ul className="divide-y divide-line border-y border-line">
            {insights.map((article, i) => (
              <Reveal as="li" key={article.slug} delay={i * 0.06}>
                <Link href={`/insights/${article.slug}`} className="group block py-10 lg:py-12">
                  <div className="grid gap-6 lg:grid-cols-[0.32fr_1fr_auto] lg:items-baseline lg:gap-10">
                    <div className="flex items-center gap-4 text-[0.8125rem] text-muted-2">
                      <span className="text-accent">{article.category}</span>
                      <span aria-hidden>·</span>
                      <time dateTime={article.date}>{dateFormatter.format(new Date(article.date))}</time>
                    </div>

                    <div>
                      <h2 className="font-display text-[clamp(1.5rem,3vw,2.125rem)] font-semibold leading-[1.1] tracking-[-0.035em] text-bone transition-colors duration-500 group-hover:text-accent">
                        {article.title}
                      </h2>
                      <p className="mt-3 max-w-2xl text-[1.0625rem] leading-relaxed text-muted">
                        {article.excerpt}
                      </p>
                      <span className="mt-4 block text-[0.8125rem] text-muted-2">{article.readingTime}</span>
                    </div>

                    <span
                      aria-hidden
                      className="hidden size-11 place-items-center rounded-full border border-line text-accent transition-[border-color,transform] duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:border-accent/40 group-hover:-translate-y-0.5 lg:grid"
                    >
                      <ArrowUpRight className="size-4" />
                    </span>
                  </div>
                </Link>
              </Reveal>
            ))}
          </ul>
        </Container>
      </section>

      <FinalCta />
    </>
  );
}
