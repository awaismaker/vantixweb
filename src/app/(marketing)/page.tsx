import { jsonLd, faqSchema, offerCatalogSchema } from '@/lib/schema';
import { Hero } from '@/components/sections/Hero';
import { TrustedBy } from '@/components/sections/TrustedBy';
import { FeaturedWork } from '@/components/sections/FeaturedWork';
import { WhyUs } from '@/components/sections/WhyUs';
import { Services } from '@/components/sections/Services';
import { WebsiteRedesign } from '@/components/sections/WebsiteRedesign';
import { Process } from '@/components/sections/Process';
import { CaseStudyScroll } from '@/components/sections/CaseStudyScroll';
import { Testimonials } from '@/components/sections/Testimonials';
import { Investment } from '@/components/sections/Investment';
import { Faq } from '@/components/sections/Faq';
import { FinalCta } from '@/components/sections/FinalCta';

export default function HomePage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(faqSchema)} />
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(offerCatalogSchema)} />

      {/* 1 — cinematic */}
      <Hero />
      {/* 2 */}
      <TrustedBy />
      {/* 3 */}
      <FeaturedWork />
      {/* 4 — cinematic */}
      <WhyUs />
      {/* 5 */}
      <Services />
      {/* 5b — the second major service, shown in full */}
      <WebsiteRedesign />
      {/* 6 */}
      <Process />
      {/* 7 — cinematic */}
      <CaseStudyScroll />
      {/* 8 */}
      <Testimonials />
      {/* 9 */}
      <Investment />
      {/* 10 */}
      <Faq />
      {/* 11 — cinematic */}
      <FinalCta />
    </>
  );
}
