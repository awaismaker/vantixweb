import { createMetadata } from '@/lib/seo';
import { jsonLd, breadcrumbSchema } from '@/lib/schema';
import { projects } from '@/data/work';
import { Container } from '@/components/ui/Container';
import { Reveal } from '@/components/ui/Reveal';
import { ProjectCard } from '@/components/ui/ProjectCard';
import { PageHero } from '@/components/layout/PageHero';
import { FinalCta } from '@/components/sections/FinalCta';

export const metadata = createMetadata({
  title: 'Our Work',
  description:
    'Selected websites built for dental groups, interior design studios, e-commerce brands, contractors, financial advisers and technology companies — with the results each one was measured against.',
  path: '/work',
  keywords: ['web design portfolio', 'website case studies', 'custom website examples'],
});

export default function WorkPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={jsonLd(
          breadcrumbSchema([
            { name: 'Home', path: '/' },
            { name: 'Work', path: '/work' },
          ]),
        )}
      />

      <PageHero
        eyebrow="Selected work"
        title={<>Work we are happy to be judged on.</>}
        description="Every project below started with a business problem rather than a design brief. The numbers next to each one are what the client agreed to measure us against."
      />

      <section aria-label="Projects" className="pb-28 lg:pb-40">
        <Container>
          <ul className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {projects.map((project, i) => (
              <Reveal as="li" key={project.slug} delay={(i % 3) * 0.08} className="h-full">
                <ProjectCard project={project} />
              </Reveal>
            ))}
          </ul>
        </Container>
      </section>

      <FinalCta />
    </>
  );
}
