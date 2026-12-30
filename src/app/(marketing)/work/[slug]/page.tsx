import Link from 'next/link';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import { createMetadata } from '@/lib/seo';
import { jsonLd, breadcrumbSchema } from '@/lib/schema';
import { projects, getProject } from '@/data/work';
import { Container } from '@/components/ui/Container';
import { Reveal } from '@/components/ui/Reveal';
import { CountUp } from '@/components/ui/CountUp';
import { SiteMockup } from '@/components/ui/SiteMockup';
import { BrowserFrame } from '@/components/ui/BrowserFrame';
import { PhoneFrame } from '@/components/ui/PhoneFrame';
import { Eyebrow } from '@/components/ui/SectionHeader';
import { AmbientGlow } from '@/components/ui/AmbientGlow';
import { ProjectCard } from '@/components/ui/ProjectCard';
import { FinalCta } from '@/components/sections/FinalCta';

type Params = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return projects.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Params) {
  const { slug } = await params;
  const project = getProject(slug);
  if (!project) return createMetadata({ title: 'Project not found', description: '', noIndex: true });

  return createMetadata({
    title: `${project.title} — ${project.industry} website`,
    description: project.description,
    path: `/work/${project.slug}`,
    keywords: [project.industry.toLowerCase(), 'website case study', ...project.services],
  });
}

export default async function ProjectPage({ params }: Params) {
  const { slug } = await params;
  const project = getProject(slug);
  if (!project) notFound();

  const others = projects.filter((p) => p.slug !== project.slug).slice(0, 3);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={jsonLd(
          breadcrumbSchema([
            { name: 'Home', path: '/' },
            { name: 'Work', path: '/work' },
            { name: project.title, path: `/work/${project.slug}` },
          ]),
        )}
      />

      <article>
        {/* ---- Header ---- */}
        <section className="relative overflow-hidden pb-16 pt-36 lg:pt-44">
          <div aria-hidden className="absolute inset-0 -z-10">
            <div className="bg-grid absolute inset-0 opacity-40 [mask-image:radial-gradient(ellipse_60%_70%_at_50%_0%,black,transparent)]" />
            <AmbientGlow className="left-1/2 top-[-14rem] size-[38rem] -translate-x-1/2" intensity={0.1} animated />
          </div>

          <Container>
            <Reveal>
              <Link
                href="/work"
                className="group inline-flex items-center gap-2 text-[0.875rem] text-muted transition-colors hover:text-bone"
              >
                <ArrowLeft aria-hidden className="size-3.5 transition-transform duration-500 group-hover:-translate-x-0.5" />
                All work
              </Link>
            </Reveal>

            <div className="mt-8 grid gap-10 lg:grid-cols-[1.25fr_0.75fr] lg:items-end">
              <div>
                <Reveal>
                  <Eyebrow>
                    {project.industry} · {project.year}
                  </Eyebrow>
                </Reveal>
                <Reveal delay={0.06}>
                  <h1 className="mt-5 text-balance-tight font-display text-[clamp(2.5rem,6vw,4.5rem)] font-semibold leading-[0.94] text-sheen">
                    {project.title}
                  </h1>
                </Reveal>
                <Reveal delay={0.12}>
                  <p className="mt-6 max-w-2xl text-lg leading-relaxed text-muted sm:text-xl">
                    {project.description}
                  </p>
                </Reveal>
              </div>

              <Reveal delay={0.16}>
                <dl className="grid grid-cols-2 gap-6 border-t border-line pt-7 sm:grid-cols-3 lg:grid-cols-1 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
                  <div>
                    <dt className="text-[0.6875rem] uppercase tracking-[0.2em] text-muted-2">Services</dt>
                    <dd className="mt-2 text-[0.9375rem] leading-relaxed text-bone/85">
                      {project.services.join(', ')}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[0.6875rem] uppercase tracking-[0.2em] text-muted-2">Stack</dt>
                    <dd className="mt-2 text-[0.9375rem] leading-relaxed text-bone/85">
                      {project.stack.join(', ')}
                    </dd>
                  </div>
                </dl>
              </Reveal>
            </div>
          </Container>
        </section>

        {/* ---- Hero visual ----
             Desktop and handset together. Most of these businesses are won on
             a phone, so showing only the browser would misrepresent the work. */}
        <Container>
          <Reveal delay={0.1}>
            <div className="relative">
              <BrowserFrame url={`${project.slug.replace(/-/g, '')}.com`}>
                {project.previewImage ? (
                  <div className="relative size-full">
                    <Image
                      src={project.previewImage}
                      alt={`${project.title} website homepage preview`}
                      fill
                      sizes="(max-width: 1024px) 100vw, 900px"
                      className="object-cover object-top"
                    />
                  </div>
                ) : (
                  project.mockup && <SiteMockup variant={project.mockup} />
                )}
              </BrowserFrame>

              {project.mobile && (
                <PhoneFrame
                  variant={project.mobile}
                  className="absolute -bottom-10 right-6 hidden w-[8rem] md:block lg:-bottom-14 lg:right-12 lg:w-[10.5rem]"
                />
              )}
            </div>
          </Reveal>
        </Container>

        {/* ---- Metrics ---- */}
        <section aria-label="Results" className="py-24 lg:py-32">
          <Container>
            <dl className="grid gap-10 border-y border-line py-12 sm:grid-cols-3">
              {project.metrics.map((metric, i) => (
                <Reveal key={metric.label} delay={i * 0.08}>
                  <dd className="font-display text-[clamp(2.5rem,5vw,3.75rem)] font-semibold leading-none tracking-[-0.05em] text-accent">
                    <CountUp value={metric.value} duration={1.8} />
                  </dd>
                  <dt className="mt-3 text-[0.9375rem] text-muted">{metric.label}</dt>
                </Reveal>
              ))}
            </dl>

            <p className="mt-6 text-[0.8125rem] text-muted-2">
              Figures reflect the twelve months following launch, measured in the client&rsquo;s own
              analytics.
            </p>
          </Container>
        </section>

        {/* ---- Narrative ---- */}
        <section aria-label="Case study" className="pb-28 lg:pb-40">
          <Container>
            <div className="grid gap-12 lg:grid-cols-3 lg:gap-16">
              {[
                ['The challenge', project.story.challenge],
                ['Our approach', project.story.approach],
                ['The outcome', project.story.outcome],
              ].map(([heading, body], i) => (
                <Reveal key={heading} delay={i * 0.09}>
                  <h2 className="font-display text-[0.6875rem] font-medium uppercase tracking-[0.22em] text-accent">
                    {heading}
                  </h2>
                  <p className="mt-5 text-[1.0625rem] leading-relaxed text-bone/85">{body}</p>
                </Reveal>
              ))}
            </div>
          </Container>
        </section>

        {/* ---- More work ---- */}
        <section aria-labelledby="more-work" className="border-t border-line py-24 lg:py-32">
          <Container>
            <div className="flex items-end justify-between gap-6">
              <h2
                id="more-work"
                className="font-display text-[clamp(1.75rem,3.4vw,2.5rem)] font-semibold tracking-[-0.04em] text-sheen"
              >
                More work
              </h2>
              <Link
                href="/work"
                className="group inline-flex shrink-0 items-center gap-1.5 text-[0.9375rem] text-muted transition-colors hover:text-bone"
              >
                View all
                <ArrowUpRight aria-hidden className="size-4 text-accent transition-transform duration-500 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </Link>
            </div>

            <ul className="mt-12 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
              {others.map((other, i) => (
                <Reveal as="li" key={other.slug} delay={i * 0.08} className="h-full">
                  <ProjectCard project={other} />
                </Reveal>
              ))}
            </ul>
          </Container>
        </section>
      </article>

      <FinalCta />
    </>
  );
}
