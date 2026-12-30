import { site, socials } from './site';
import { faqs } from '@/data/faq';
import {
  DEFAULT_DOMAIN_YEARS,
  DEFAULT_HOSTING_YEARS,
  calculatePlanTotal,
  plans,
} from '@/data/plans';

/** Renders any JSON-LD object as a script tag. */
export function jsonLd(data: object) {
  return {
    __html: JSON.stringify(data).replace(/</g, '\\u003c'),
  };
}

export const organizationSchema = {
  '@context': 'https://schema.org',
  '@type': 'ProfessionalService',
  '@id': `${site.url}/#organization`,
  name: site.name,
  legalName: site.legalName,
  description: site.description,
  url: site.url,
  email: site.email,
  telephone: site.phoneHref,
  foundingDate: site.founded,
  priceRange: '$$$',
  areaServed: ['US', 'CA', 'GB', 'EU'],
  serviceType: [
    'Custom Web Design',
    'Web Development',
    'Website Redesign',
    'SEO Optimization',
    'Website Maintenance',
  ],
  sameAs: socials.map((s) => s.href),
};

export const websiteSchema = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  '@id': `${site.url}/#website`,
  url: site.url,
  name: site.name,
  description: site.description,
  publisher: { '@id': `${site.url}/#organization` },
  inLanguage: 'en-US',
};

export const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: faqs.map((f) => ({
    '@type': 'Question',
    name: f.question,
    acceptedAnswer: { '@type': 'Answer', text: f.answer },
  })),
};

export const offerCatalogSchema = {
  '@context': 'https://schema.org',
  '@type': 'OfferCatalog',
  name: 'Website Investment',
  url: `${site.url}/investment`,
  itemListElement: plans.map((p) => {
    const startingPrice = calculatePlanTotal(p, DEFAULT_HOSTING_YEARS, DEFAULT_DOMAIN_YEARS);
    return {
      '@type': 'Offer',
      name: p.name,
      description: p.bestFor,
      price: startingPrice,
      priceCurrency: 'PKR',
      priceSpecification: {
        '@type': 'PriceSpecification',
        minPrice: startingPrice,
        priceCurrency: 'PKR',
        valueAddedTaxIncluded: false,
      },
      availability: 'https://schema.org/InStock',
      seller: { '@id': `${site.url}/#organization` },
    };
  }),
};

export function breadcrumbSchema(trail: { name: string; path: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: trail.map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: item.name,
      item: `${site.url}${item.path}`,
    })),
  };
}

export function articleSchema(input: {
  title: string;
  description: string;
  slug: string;
  date: string;
  author: string;
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: input.title,
    description: input.description,
    datePublished: input.date,
    dateModified: input.date,
    author: { '@type': 'Person', name: input.author },
    publisher: { '@id': `${site.url}/#organization` },
    mainEntityOfPage: `${site.url}/insights/${input.slug}`,
  };
}
