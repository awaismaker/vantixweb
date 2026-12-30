export type Package = {
  id: string;
  name: string;
  price: string;
  priceValue: number;
  summary: string;
  bestFor: string;
  timeline: string;
  features: string[];
  included: string[];
  highlighted: boolean;
  /** Overrides the highlighted-tier badge text (default "Most chosen"). */
  badgeLabel?: string;
  /** Overrides the card's closing restatement line (default assumes a from-scratch build's hosting/domain inclusions, which doesn't fit a redesign of an existing site). */
  footnote?: string;
};

/** Every package ships with these — stated once, shown on each card. */
const universalInclusions = [
  'Hosting included for one year',
  'Domain included for one year',
  'SSL certificate & HTTPS',
  'Deployment and go-live handled for you',
  'Post-launch support',
];

/** Restatement line for a redesign card — the existing site is what's being kept and rebuilt, not replaced with new hosting/domain. */
const redesignFootnote = 'Plus a staging link to preview against your live site, cross-device QA, and post-launch support.';

/**
 * The second way to work with Vantage: transforming a site that already
 * exists, rather than building one from scratch (see the unified `plans` in
 * `@/data/plans` for that). Same `Package` shape so it renders through the
 * exact same pricing-card markup — only the content differs.
 */
export const redesignPackages: Package[] = [
  {
    id: 'redesign-starter',
    name: 'Redesign Starter',
    price: 'Starting at PKR 85,000',
    priceValue: 85000,
    summary: 'For businesses that need a serious visual and UX refresh.',
    bestFor: 'Sites that feel dated or are underperforming',
    timeline: '2–3 weeks',
    features: [
      'Up to 5 pages',
      'Complete visual redesign',
      'Responsive redesign',
      'UX improvements',
      'Modern typography and layout',
      'Basic interactions and animations',
      '1 revision round',
    ],
    included: universalInclusions,
    highlighted: false,
    footnote: redesignFootnote,
  },
  {
    id: 'redesign-business',
    name: 'Redesign Business',
    price: 'Starting at PKR 150,000',
    priceValue: 150000,
    summary: 'The complete redesign for an established business ready to compete on experience, not just information.',
    bestFor: 'Growing businesses ready for a conversion-focused rebuild',
    timeline: '3–5 weeks',
    features: [
      'Up to 12 pages',
      'Complete UI/UX redesign',
      'Custom art direction',
      'Responsive rebuild',
      'Advanced interactions',
      'Conversion-focused structure',
      '2 revision rounds',
      'SEO fundamentals',
    ],
    included: universalInclusions,
    highlighted: true,
    badgeLabel: 'Most popular',
    footnote: redesignFootnote,
  },
  {
    id: 'redesign-premium',
    name: 'Redesign Premium',
    price: 'Starting at PKR 210,000',
    priceValue: 210000,
    summary: 'For businesses that want their website completely reimagined.',
    bestFor: 'Brands ready for a flagship, fully art-directed rebuild',
    timeline: '6–10 weeks',
    features: [
      'Unlimited pages within scope',
      'Fully art-directed redesign',
      'Complete UX transformation',
      'Custom interactions and animations',
      'Advanced responsive implementation',
      'Conversion strategy',
      'Unlimited revisions within scope',
      '90 days priority support',
    ],
    included: universalInclusions,
    highlighted: false,
    footnote: redesignFootnote,
  },
];

export type AddOn = {
  name: string;
  description: string;
};

export const addOns: AddOn[] = [
  {
    name: 'Admin Dashboard',
    description: 'A private area for your team to manage records, submissions or inventory.',
  },
  {
    name: 'Authentication',
    description: 'Secure accounts, roles and permissions — including client or member portals.',
  },
  {
    name: 'Booking System',
    description: 'Real-time availability, scheduling, reminders and calendar sync.',
  },
  {
    name: 'Payment Gateway',
    description: 'Stripe or PayPal for one-off payments, deposits or recurring subscriptions.',
  },
  {
    name: 'Content Management System',
    description: 'Edit any page, post or product yourself, safely, without touching code.',
  },
  {
    name: 'API Integration',
    description: 'Connect your CRM, ERP, inventory or any third-party service you already run on.',
  },
];

export const carePlans = [
  {
    name: 'Essential Care',
    price: '$99 / month',
    items: ['Uptime monitoring', 'Security & dependency updates', 'Daily backups', 'Email support'],
  },
  {
    name: 'Growth Care',
    price: '$249 / month',
    items: [
      'Everything in Essential',
      '3 hours of content & design changes',
      'Monthly performance report',
      'Priority response within one business day',
    ],
  },
];
