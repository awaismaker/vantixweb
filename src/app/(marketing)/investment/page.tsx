import { createMetadata } from '@/lib/seo';
import { jsonLd, breadcrumbSchema, offerCatalogSchema, faqSchema } from '@/lib/schema';
import { faqs } from '@/data/faq';
import { PageHero } from '@/components/layout/PageHero';
import { Investment } from '@/components/sections/Investment';
import { Faq } from '@/components/sections/Faq';
import { FinalCta } from '@/components/sections/FinalCta';

export const metadata = createMetadata({
  title: 'Website Investment',
  description:
    'Transparent website pricing in PKR: Starter from PKR 22,000, Premium from PKR 23,000, Business from PKR 35,000, and Unlimited from PKR 52,500 — website build with 1 year of hosting and 1 year of domain included, plus configurable 1, 2, or 4-year hosting and 1, 2, 3, 5, or 10-year domain terms.',
  path: '/investment',
  keywords: [
    'website pricing',
    'how much does a website cost',
    'small business website cost',
    'custom website price',
  ],
});

/** Pricing-relevant questions surface first on this page. */
const pricingFaqs = [
  faqs[5], // custom functionality pricing
  faqs[3], // hosting & domain
  faqs[0], // timeline
  faqs[9], // why not a template
  faqs[8], // after launch
  faqs[2], // content
].filter(Boolean);

export default function InvestmentPage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(offerCatalogSchema)} />
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(faqSchema)} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={jsonLd(
          breadcrumbSchema([
            { name: 'Home', path: '/' },
            { name: 'Website Investment', path: '/investment' },
          ]),
        )}
      />

      <PageHero
        eyebrow="Website investment"
        title={<>What a website costs, stated plainly.</>}
        description="Four unified plans, each a fixed price for a defined scope — the website build with 1 year of hosting and 1 year of domain together, in PKR. Choose your hosting and domain durations on each card. You will have a firm number before any work begins."
        align="center"
      />

      <Investment showHeader={false} showRedesign />
      <Faq items={pricingFaqs} />
      <FinalCta />
    </>
  );
}