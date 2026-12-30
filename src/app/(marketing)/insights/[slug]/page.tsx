import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { createMetadata } from '@/lib/seo';
import { jsonLd, breadcrumbSchema, articleSchema } from '@/lib/schema';
import { insights, getInsight } from '@/data/insights';
import { Container } from '@/components/ui/Container';
import { Reveal } from '@/components/ui/Reveal';
import { Eyebrow } from '@/components/ui/SectionHeader';
import { AmbientGlow } from '@/components/ui/AmbientGlow';
import { FinalCta } from '@/components/sections/FinalCta';

type Params = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return insights.map((i) => ({ slug: i.slug }));
}

export async function generateMetadata({ params }: Params) {
  const { slug } = await params;
  const article = getInsight(slug);
  if (!article) return createMetadata({ title: 'Article not found', description: '', noIndex: true });

  return createMetadata({
    title: article.title,
    description: article.excerpt,
    path: `/insights/${article.slug}`,
    type: 'article',
    publishedTime: article.date,
    keywords: [article.category.toLowerCase(), 'web design advice'],
  });
}

const dateFormatter = new Intl.DateTimeFormat('en-US', {
  year: 'numeric',
  month: 'long',
  day: 'numeric',
  timeZone: 'UTC',
});

export default async function InsightPage({ params }: Params) {
  const { slug } = await params;
  const article = getInsight(slug);
  if (!article) notFound();

  const more = insights.filter((i) => i.slug !== article.slug).slice(0, 3);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={jsonLd(
          articleSchema({
            title: article.title,
            description: article.excerpt,
            slug: article.slug,
            date: article.date,
            author: article.author,
          }),
        )}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={jsonLd(
          breadcrumbSchema([
            { name: 'Home', path: '/' },
            { name: 'Insights', path: '/insights' },
            { name: article.title, path: `/insights/${article.slug}` },
          ]),
        )}
      />

      <article>
        <header className="relative overflow-hidden pb-14 pt-36 lg:pt-44">
          <div aria-hidden className="absolute inset-0 -z-10">
            <div className="bg-grid absolute inset-0 opacity-35 [mask-image:radial-gradient(ellipse_60%_70%_at_50%_0%,black,transparent)]" />
            <AmbientGlow className="left-1/2 top-[-15rem] size-[36rem] -translate-x-1/2" intensity={0.1} animated />
          </div>

          <Container size="narrow">
            <Reveal>
              <Link
                href="/insights"
                className="group inline-flex items-center gap-2 text-[0.875rem] text-muted transition-colors hover:text-bone"
              >
                <ArrowLeft aria-hidden className="size-3.5 transition-transform duration-500 group-hover:-translate-x-0.5" />
                All insights
              </Link>
            </Reveal>

            <Reveal delay={0.06}>
              <div className="mt-8">
                <Eyebrow>{article.category}</Eyebrow>
              </div>
            </Reveal>

            <Reveal delay={0.1}>
              <h1 className="mt-6 text-balance-tight font-display text-[clamp(2.125rem,5vw,3.5rem)] font-semibold leading-[1.02] text-sheen">
                {article.title}
              </h1>
            </Reveal>

            <Reveal delay={0.16}>
              <div className="mt-7 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line pt-6 text-[0.875rem] text-muted">
                <span>{article.author}</span>
                <span aria-hidden className="text-muted-2">·</span>
                <time dateTime={article.date}>{dateFormatter.format(new Date(article.date))}</time>
                <span aria-hidden className="text-muted-2">·</span>
                <span>{article.readingTime}</span>
              </div>
            </Reveal>
          </Container>
        </header>

        <div className="pb-24 lg:pb-32">
          <Container size="narrow">
            <Reveal delay={0.08}>
              <div className="space-y-6">
                {article.body.map((block, i) => {
                  if (block.type === 'h2') {
                    return (
                      <h2
                        key={i}
                        className="pt-8 font-display text-[clamp(1.375rem,2.6vw,1.75rem)] font-semibold tracking-[-0.035em] text-bone"
                      >
                        {block.content as string}
                      </h2>
                    );
                  }
                  if (block.type === 'ul') {
                    return (
                      <ul key={i} className="space-y-3">
                        {(block.content as string[]).map((item) => (
                          <li key={item} className="flex items-start gap-3 text-[1.0625rem] leading-relaxed text-bone/85">
                            <span aria-hidden className="mt-[0.6rem] size-1.5 shrink-0 rounded-full bg-accent/70" />
                            {item}
                          </li>
                        ))}
                      </ul>
                    );
                  }
                  return (
                    <p key={i} className="text-[1.0625rem] leading-[1.75] text-bone/85">
                      {block.content as string}
                    </p>
                  );
                })}
              </div>
            </Reveal>
          </Container>
        </div>

        <section aria-labelledby="more-reading" className="border-t border-line py-20 lg:py-28">
          <Container size="narrow">
            <h2
              id="more-reading"
              className="font-display text-[0.6875rem] font-medium uppercase tracking-[0.22em] text-muted-2"
            >
              Keep reading
            </h2>
            <ul className="mt-8 divide-y divide-line border-y border-line">
              {more.map((other) => (
                <li key={other.slug}>
                  <Link href={`/insights/${other.slug}`} className="group flex items-baseline justify-between gap-6 py-6">
                    <span className="font-display text-[1.125rem] font-medium tracking-[-0.025em] text-bone transition-colors duration-500 group-hover:text-accent">
                      {other.title}
                    </span>
                    <span className="shrink-0 text-[0.8125rem] text-muted-2">{other.readingTime}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </Container>
        </section>
      </article>

      <FinalCta />
    </>
  );
}
