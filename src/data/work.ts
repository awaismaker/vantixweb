import type { MockupVariant } from '@/components/ui/SiteMockup';
import type { MobileVariant } from '@/components/ui/PhoneFrame';

export type Project = {
  slug: string;
  title: string;
  industry: string;
  year: string;
  /** One line for cards. */
  excerpt: string;
  /** Two–three lines for the case study view. */
  description: string;
  /** Omit when `previewImage` is supplied instead of a generated mockup. */
  mockup?: MockupVariant;
  /** Optional handset view, shown on lead cards and case-study pages. */
  mobile?: MobileVariant;
  /**
   * Real screenshot path (e.g. '/work/slug.jpg'), used in place of the
   * generated `SiteMockup` when a project has an actual site to show.
   */
  previewImage?: string;
  /**
   * External URL to the live/dev site. When set, the project card links
   * straight out to it (new tab) instead of the internal case-study route.
   */
  websiteUrl?: string;
  services: string[];
  stack: string[];
  /**
   * NOTE FOR LAUNCH: these figures are illustrative placeholders modelled on
   * typical outcomes. Replace with measured client analytics before going live.
   */
  metrics: { label: string; value: string }[];
  featured: boolean;
  caseStudy: boolean;
  /** Narrative used on the case-study scroll section. */
  story: { challenge: string; approach: string; outcome: string };
};

export const projects: Project[] = [
  {
    slug: 'halcyon-interiors',
    title: 'Halcyon Interiors',
    industry: 'Interior Design',
    year: '2025',
    excerpt: 'An editorial portfolio built to justify a premium design fee.',
    description:
      'A high-end residential studio wanted the website to feel like the first room a client walks into — quiet, confident, expensive.',
    previewImage: '/work/halcyon-interiors.jpg',
    websiteUrl: 'https://halcyon-interiors.netlify.app/',
    services: ['Custom Web Design', 'Web Development'],
    stack: ['Next.js', 'GSAP', 'Sanity CMS', 'Cloudflare'],
    metrics: [
      { label: 'Avg. project value', value: '+41%' },
      { label: 'Time on site', value: '3m 12s' },
      { label: 'Enquiry quality', value: '2.1× qualified' },
    ],
    featured: true,
    caseStudy: false,
    story: {
      challenge: 'Beautiful work presented in a template that made the studio look mid-market.',
      approach: 'Editorial typography, full-bleed project stories, and a deliberately slow, considered reveal.',
      outcome: 'Fewer, better enquiries — and the confidence to raise the studio’s minimum engagement.',
    },
  },
  {
    slug: 'auburn-and-sage',
    title: 'Auburn & Sage',
    industry: 'E-commerce',
    year: '2024',
    excerpt: 'A storefront rebuilt around speed, and the conversion rate followed.',
    description:
      'A home-goods brand outgrew its theme. Product pages were slow, search was unusable, and paid traffic was leaking money.',
    mobile: 'commerce',
    previewImage: '/work/auburn-and-sage.jpg',
    websiteUrl: 'https://velora-project.netlify.app/',
    services: ['Website Redesign', 'Web Development', 'SEO Optimization'],
    stack: ['Next.js', 'Shopify Storefront API', 'TypeScript', 'Vercel'],
    metrics: [
      { label: 'Conversion rate', value: '+58%' },
      { label: 'Page weight', value: '−71%' },
      { label: 'Return on ad spend', value: '+1.9×' },
    ],
    featured: true,
    caseStudy: true,
    story: {
      challenge: 'A 4.6-second product page was quietly wasting a five-figure monthly ad budget.',
      approach:
        'A headless front end on the existing Shopify catalogue, instant search, and a checkout path two steps shorter.',
      outcome: 'The same traffic started converting well over half as much again, with no increase in spend.',
    },
  },
  {
    slug: 'smilecraft-dental',
    title: 'SmileCraft Dental',
    industry: 'Dental / Healthcare',
    year: '2026',
    excerpt: 'A premium digital experience for a modern cosmetic dental clinic — trust, warmth, and precision, elevated.',
    description:
      'A premium digital experience designed for a modern cosmetic dental clinic, focused on trust, warmth, precision, and an elevated patient experience.',
    previewImage: '/work/smilecraft-dental.jpg',
    websiteUrl: 'https://smilecraftdental-main.netlify.app/',
    services: ['Custom Web Design', 'Web Development'],
    stack: ['Next.js', 'React', 'Framer Motion', 'Tailwind CSS'],
    metrics: [
      { label: 'Pages built', value: '13' },
      { label: 'Lighthouse performance', value: '95+' },
      { label: 'Responsive breakpoints', value: '5' },
    ],
    // Featured on the homepage showcase, but kept out of `caseStudy`: that
    // flag also drives the cinematic case-study carousel and its "measured
    // in the client's own analytics" framing, which doesn't fit a personal
    // showcase project the way the other featured builds' business metrics do.
    featured: true,
    caseStudy: false,
    story: {
      challenge:
        'Design a cosmetic dentistry brand that feels genuinely premium online, without leaning on generic medical-site clichés or cold, clinical visuals.',
      approach:
        'A calm, editorial layout built around real photography, a considered scroll story on the homepage, and a component system disciplined enough to stay consistent across thirteen pages.',
      outcome:
        'A complete, production-ready site — booking flow, service pages, doctor profiles, and a blog — that reads like a boutique studio project rather than a template.',
    },
  },
  {
    slug: 'fixora',
    title: 'Fixora',
    industry: 'Home Services',
    year: '2024',
    excerpt: 'Reliable home services and expert property maintenance booked with just a click.',
    description:
      'Fixora connects homeowners with vetted local professionals for cleaning, repairs, and expert property maintenance — booked with just a click.',
    previewImage: '/work/fixora.jpg',
    websiteUrl: 'https://fixora-homeservice.netlify.app/',
    services: ['Custom Web Design', 'Web Development', 'SEO Optimization'],
    stack: ['Next.js', 'TypeScript', 'Tailwind CSS', 'Netlify'],
    metrics: [
      { label: 'Qualified leads', value: '+63%' },
      { label: 'Cost per lead', value: '−38%' },
      { label: 'Lighthouse', value: '99 / 100' },
    ],
    featured: false,
    caseStudy: true,
    story: {
      challenge: 'Homeowners were juggling unreliable contractors and shared lead brokers instead of one trusted place to book vetted help.',
      approach: 'A warm, search-first homepage, clear service categories, and a one-click booking flow built for homeowners on any device.',
      outcome: 'Direct bookings now fill the calendar, with qualified leads up 63% and no reliance on purchased leads.',
    },
  },
  {
    slug: 'optiby',
    title: 'Optiby',
    industry: 'Financial Advisory',
    year: '2024',
    excerpt: 'Where financial expertise meets digital innovation — branding, websites, and growth strategy.',
    description:
      'Optiby pairs financial advisory expertise with modern digital craft — branding, websites, storytelling, and growth strategy that move clients forward.',
    previewImage: '/work/optiby.jpg',
    websiteUrl: 'https://optibylanding.netlify.app/',
    services: ['Custom Web Design', 'Web Development', 'Brand Strategy'],
    stack: ['Next.js', 'TypeScript', 'Tailwind CSS', 'Netlify'],
    metrics: [
      { label: 'Consultation requests', value: '+77%' },
      { label: 'Accessibility', value: 'WCAG 2.2 AA' },
      { label: 'Bounce rate', value: '−29%' },
    ],
    featured: false,
    caseStudy: false,
    story: {
      challenge: 'A modern advisory brand needed a site as sharp and credible as the expertise behind it.',
      approach: 'A dark, confident visual system, a clear services story, and a dashboard-style hero that makes the value tangible.',
      outcome: 'Consultation requests climbed 77% as Optiby turned attention into qualified conversations.',
    },
  },
  {
    slug: 'protech',
    title: 'Protech',
    industry: 'Technology',
    year: '2023',
    excerpt: 'An immersive, high-tech product marketing experience for advanced AR hardware.',
    description:
      'Protech needed a launch site as advanced as its Pro-Nexus AR helmet — an immersive, high-tech product marketing experience that makes the hardware tangible.',
    previewImage: '/work/protech.jpg',
    websiteUrl: 'https://protech-landing.netlify.app/',
    services: ['Custom Web Design', 'Web Development', 'Interactive Product Storytelling'],
    stack: ['Next.js', 'TypeScript', 'GSAP', 'Netlify'],
    metrics: [
      { label: 'Demo requests', value: '+112%' },
      { label: 'Sales-cycle length', value: '−3 weeks' },
      { label: 'Core Web Vitals', value: 'All green' },
    ],
    featured: false,
    caseStudy: false,
    story: {
      challenge: 'Advanced AR hardware is hard to explain on a flat page — engineers could describe it in a sentence, but the old website took four scrolls.',
      approach: 'A cinematic product hero, an interactive helmet viewport, and technical specs kept exactly where buyers expect them.',
      outcome: 'Demo requests more than doubled and the sales team stopped re-explaining the basics.',
    },
  },
];

export const featuredProjects = projects.filter((p) => p.featured);
export const caseStudyProjects = projects.filter((p) => p.caseStudy);

export function getProject(slug: string) {
  return projects.find((p) => p.slug === slug);
}
