export const HOSTING_DURATIONS = [1, 2, 4] as const;
export const DOMAIN_DURATIONS = [1, 2, 3, 5, 10] as const;

export type HostingYears = (typeof HOSTING_DURATIONS)[number];
export type DomainYears = (typeof DOMAIN_DURATIONS)[number];

export const DEFAULT_HOSTING_YEARS: HostingYears = 1;
export const DEFAULT_DOMAIN_YEARS: DomainYears = 1;

/**
 * Exact PKR totals keyed by [hostingYears][domainYears]. Every plan must
 * supply a total for each hosting/domain combination — TypeScript enforces
 * that no duration option is left out.
 */
export type PlanPricingMatrix = Record<HostingYears, Record<DomainYears, number>>;

export type Plan = {
  id: string;
  name: string;
  timeline: string;
  bestFor: string;
  /** What the domain portion is called in the card's selected-term note. */
  domainTermLabel?: string;
  /** Exact totals for every hosting/domain combination, in PKR. */
  pricingMatrix: PlanPricingMatrix;
  /** The website build scope — design, pages, SEO, revisions. */
  websiteFeatures: string[];
  /** What the site runs on — storage, mail, SSL, support. */
  hostingFeatures: string[];
  highlighted: boolean;
  badgeLabel?: string;
};

/**
 * Vantage's single unified pricing model: every plan is a website build and
 * its hosting/domain together, priced in PKR. Each plan declares an exact
 * lookup matrix keyed by hosting/domain years so the card can display the
 * confirmed total for any combination.
 */
export const plans: Plan[] = [
  {
    id: 'starter',
    name: 'Starter',
    timeline: '1–2 weeks',
    bestFor: 'New businesses, solo operators, one clear offer',
    domainTermLabel: 'Custom Domain',
    pricingMatrix: {
      1: { 1: 22000, 2: 26000, 3: 30000, 5: 39000, 10: 62000 },
      2: { 1: 26000, 2: 30000, 3: 34000, 5: 44000, 10: 68000 },
      4: { 1: 33000, 2: 37000, 3: 41000, 5: 51000, 10: 74000 },
    },
    websiteFeatures: [
      'Up to 5 custom-designed pages',
      'Mobile-first responsive build',
      'Contact form with email notifications',
      'Google Analytics & Search Console setup',
      'Core on-page SEO setup',
      'Google Business Profile optimisation',
      'Speed-optimised, 90+ Lighthouse target',
      '1 round of revisions',
    ],
    hostingFeatures: [
      '1 Website',
      '10 GB SSD Storage',
      'Free Weekly Backups',
      '1 Free Business Mailbox',
      'Unlimited Free SSL & Security Protection',
      'LiteSpeed Web Server & Caching',
      '1-Click WordPress Installation & Integration',
      'AI Website Builder & Drag-and-Drop Builder',
      'Built-in Visual Code Editing (5 Vibe Coding Credits)',
      'Node.js Support',
      '24/7 Expert Technical Support',
    ],
    highlighted: false,
  },
  {
    id: 'premium',
    name: 'Premium',
    timeline: '2–4 weeks',
    bestFor: 'Growing creators, small businesses, multi-service sites',
    pricingMatrix: {
      1: { 1: 23000, 2: 30000, 3: 35000, 5: 47000, 10: 71000 },
      2: { 1: 29000, 2: 35500, 3: 42000, 5: 53000, 10: 77000 },
      4: { 1: 40000, 2: 47500, 3: 54000, 5: 65000, 10: 89000 },
    },
    websiteFeatures: [
      'Up to 12 custom-designed pages',
      'Copy guidance & messaging framework',
      'Blog or resources section with CMS',
      'Service and location landing pages',
      'Advanced SEO & Schema.org markup',
      'Lead capture with CRM integration',
      'Subtle scroll & hover animation',
      'Conversion tracking and event setup',
      '2 rounds of revisions',
    ],
    hostingFeatures: [
      'Up to 3 Websites',
      'Free Custom Domain Included',
      '20 GB SSD Storage',
      'Free Weekly Backups',
      '2 Free Business Mailboxes per website',
      'Unlimited Free SSL & Security Protection',
      'LiteSpeed Enterprise Web Server',
      'Built-in Global CDN for Maximum Speed',
      'Integrated E-commerce & AI Tools',
      'AI Email Marketing Tools',
      '1-Click WordPress & Staging Tools',
      'Drag-and-Drop Builder + Vibe Coding Credits',
      '24/7 Expert Technical Support',
    ],
    highlighted: false,
  },
  {
    id: 'business',
    name: 'Business',
    timeline: '3–5 weeks',
    bestFor: 'Established businesses, e-commerce, growing brands',
    pricingMatrix: {
      1: { 1: 35000, 2: 40000, 3: 45500, 5: 56000, 10: 84000 },
      2: { 1: 49000, 2: 54500, 3: 60000, 5: 70000, 10: 93000 },
      4: { 1: 63500, 2: 69000, 3: 74500, 5: 84500, 10: 109000 },
    },
    websiteFeatures: [
      'Up to 25 custom-designed pages',
      'High-converting e-commerce or lead generation architecture',
      'Custom CMS setup with full client training',
      'Technical SEO programme & content plan',
      'Advanced animations & interactive elements',
      'Performance budget with monitoring',
      '3 rounds of revisions',
      '60 days of priority support',
    ],
    hostingFeatures: [
      'Up to 50 Websites',
      'Free Custom Domain Included',
      '50 GB High-Performance SSD Storage',
      'Free Weekly Backups',
      '5 Free Business Mailboxes per website',
      'Unlimited Free SSL & Security Protection',
      'High-Speed LiteSpeed Server + Global CDN Network',
      'Full Integrated E-commerce Suite + AI Marketing Suite',
      '1-Click WordPress & Staging Tools',
      'Drag-and-Drop Builder + Vibe Coding Credits',
      'Node.js Support',
      'Priority 24/7 Expert Technical Support',
    ],
    highlighted: true,
    badgeLabel: 'Most popular',
  },
  {
    id: 'unlimited',
    name: 'Unlimited',
    timeline: '4–8 weeks',
    bestFor: 'Established brands, high-traffic stores, enterprise applications',
    pricingMatrix: {
      1: { 1: 52500, 2: 58000, 3: 63500, 5: 74000, 10: 101500 },
      2: { 1: 77500, 2: 80000, 3: 88500, 5: 99500, 10: 127000 },
      4: { 1: 122000, 2: 128000, 3: 133000, 5: 144000, 10: 176000 },
    },
    websiteFeatures: [
      'Unlimited pages, fully art-directed',
      'Bespoke design system & component library',
      'Cinematic scroll & interaction design',
      'Full headless CMS with editor training',
      'Technical SEO programme & content plan',
      'A/B-ready landing page architecture',
      'Accessibility audit to WCAG 2.2 AA',
      'Performance budget with monitoring',
      'Unlimited revisions within scope',
      '90 days of priority support',
    ],
    hostingFeatures: [
      'Unlimited Websites',
      'Free Custom Domain Included',
      '50 GB Ultra-Fast NVMe Storage',
      'Automated Daily Backups + Easy Instant Restore (24-Hour Snapshots)',
      'Unlimited Business Mailboxes per website',
      'Unlimited Free SSL & Advanced Security Protection',
      'Global CDN Included',
      'Full E-commerce Suite + AI Tools Suite + AI Email Marketing',
      'Expanded Vibe Coding Credits (15 Credits)',
      '1-Click WordPress & Staging Tools',
      'Highest Priority 24/7 Expert Technical Support',
    ],
    highlighted: false,
  },
];

/**
 * Exact price for any supported hosting/domain combination, read straight
 * from the plan's [hostingYears][domainYears] lookup matrix.
 */
export function calculatePlanTotal(
  plan: Plan,
  hostingYears: HostingYears,
  domainYears: DomainYears,
): number {
  return plan.pricingMatrix[hostingYears][domainYears];
}