/**
 * Business knowledge for the local AI pipeline (Ollama).
 *
 * Edit this file to change what the assistant knows and says about Vantage's
 * services, pricing, and process - nothing about the business is hardcoded
 * anywhere else in agent.ts. This is deliberately plain data, not
 * prompt-engineering: `renderBusinessKnowledgeForPrompt` below turns it into
 * text once, in one place, so the structure stays easy to review and edit
 * without touching any AI-specific code.
 *
 * SOURCE OF TRUTH: Vantage_Business_Knowledge_Sheet.md (v1.0, supplied by the
 * owner from a website walkthrough). Every price, package inclusion, and
 * rule below is transcribed from that sheet, not invented. Where the sheet
 * itself says a detail is unconfirmed (e.g. a standalone SaaS package, a
 * specific time zone commitment), that is preserved as an explicit
 * "unconfirmed" instruction below rather than resolved either way.
 */

export interface CompanyInfo {
  name: string;
  description: string;
  /** The two positioning lines the website uses - not marketing fluff invented here, transcribed from the sheet. */
  tagline: string | null;
  closingMessage: string | null;
}

export interface ServiceItem {
  id: string;
  name: string;
  description: string;
  highlights: string[];
}

/** Confirmed as offered, but never fixed-priced - see quoteRules and the hard rules in the render function. */
export interface CustomFunctionalityInfo {
  examples: string[];
  rules: string[];
}

export interface PackageItem {
  id: string;
  name: string;
  /** A starting price for a defined scope, not a guarantee every project costs exactly this - see quoteRules. Leave null only if genuinely undefined. */
  priceRange: string | null;
  timeline: string | null;
  bestFor: string[];
  includes: string[];
}

export interface FaqItem {
  question: string;
  answer: string;
}

export interface ContactInfo {
  email: string | null;
  phone: string | null;
  website: string | null;
  ctas: string[];
}

/** Canned phrasing for "I don't know" situations - taken directly from the sheet's own preferred wording. */
export interface UnknownInfoResponses {
  general: string;
  customPricing: string;
  unsupportedOrUnconfirmed: string;
}

export interface BusinessKnowledge {
  company: CompanyInfo;
  /** Confirmed service categories only - see `unconfirmedCapabilities` for anything not established one way or the other. */
  services: ServiceItem[];
  customFunctionality: CustomFunctionalityInfo;
  /**
   * Things a visitor might ask about that the source sheet explicitly does
   * NOT resolve either way (e.g. a standalone SaaS-product package/price,
   * working across time zones). Kept as an explicit list, not silently
   * omitted, so the model is told to say it can't confirm rather than
   * guessing yes or no.
   */
  unconfirmedCapabilities: string[];
  packages: PackageItem[];
  includedWithEveryPackage: string[];
  faqs: FaqItem[];
  /** Plain-language rules for how pricing/quoting must work. */
  quoteRules: string[];
  /** What the assistant should try to learn before a project can be scoped or handed to the team. */
  infoToCollect: string[];
  /** Direct transcription of the sheet's "the AI should NOT" list - kept verbatim, not merged into other sections, so it stays easy to audit against the source. */
  salesBehaviorDoNot: string[];
  unknownInfoResponses: UnknownInfoResponses;
  contact: ContactInfo;
}

export const BUSINESS_KNOWLEDGE: BusinessKnowledge = {
  company: {
    name: 'Vantage',
    description: 'A premium web design and development studio.',
    tagline: 'We Build Digital Experiences That Grow Businesses.',
    closingMessage: 'Your Website Should Be Your Best Salesperson.',
  },

  services: [
    {
      id: 'web-design',
      name: 'Web Design',
      description: 'Premium, custom-designed websites.',
      highlights: [
        'Art direction and full-page design',
        'Responsive design across devices',
        'Component/system-based design',
        'Motion and interaction design where appropriate',
        'Accessibility considerations',
      ],
    },
    {
      id: 'web-development',
      name: 'Web Development',
      description: 'Hand-built development, using Next.js and TypeScript.',
      highlights: [
        'Component development',
        'CMS integrations',
        'Cross-device QA',
        'Deployment and launch support',
      ],
    },
    {
      id: 'website-redesign',
      name: 'Website Redesign',
      description: "Preserve useful rankings/content where appropriate, and replace parts of the site that are costing the business customers.",
      highlights: ['Protects SEO and improves performance/conversion during a redesign'],
    },
    {
      id: 'seo-optimization',
      name: 'SEO Optimization',
      description: 'Technical SEO foundations built into every project.',
      highlights: [
        'Clean markup, real speed/performance, structured data',
        'Pages built around search intent',
        'Core on-page SEO setup and Google Business Profile optimization',
        'Advanced SEO and schema markup in the Business package',
        'Technical SEO programme and content plan in the Premium package',
      ],
    },
    {
      id: 'care-and-maintenance',
      name: 'Care & Maintenance',
      description: 'Keeping a website fast and secure after launch.',
      highlights: ['Updates', 'Monitoring', 'Backups', 'Ongoing support'],
    },
  ],

  customFunctionality: {
    examples: [
      'Payment gateway integration (Stripe or PayPal) - one-off payments, deposits, or recurring subscriptions',
      'Content Management System - lets the client/team edit pages, posts, or products without touching code',
      'API integration - connecting the website to a CRM, ERP, inventory system, or other third-party service',
      'Authentication systems',
      'Booking systems',
      'Admin dashboards',
    ],
    rules: [
      'Custom functionality is quoted separately based on project scope - never included automatically in a package price.',
      'Requirements are properly scoped and a fixed price is given before work begins.',
      "Never billed as open-ended hourly work - always a fixed price agreed up front.",
      'Never invent a specific number for custom functionality - scope it first, then say the team will follow up with a fixed quote.',
    ],
  },

  // The source sheet explicitly declines to resolve these either way -
  // see section 20 (SaaS/standalone software) and the time-zone FAQ. Do not
  // move anything here into `services` (a "yes") or delete it (a "no")
  // without new, confirmed information.
  unconfirmedCapabilities: [
    'A standalone SaaS-product package or SaaS-specific pricing (the site supports custom functionality and integrations, but does not establish a separate SaaS package or price)',
    'Working with clients outside a specific time zone',
  ],

  packages: [
    {
      id: 'starter',
      name: 'Starter Website',
      priceRange: '$699 (starting price)',
      timeline: '1-2 weeks',
      bestFor: ['New businesses', 'Solo operators', 'Businesses with one clear offer'],
      includes: [
        'Up to 5 custom-designed pages',
        'Mobile-first responsive build',
        'Contact form with email notifications',
        'Google Analytics & Search Console',
        'Core on-page SEO setup',
        'Google Business Profile optimization',
        'Speed-optimized, 90+ Lighthouse target',
        '1 round of revisions',
      ],
    },
    {
      id: 'business',
      name: 'Business Website',
      priceRange: '$1,499 (starting price)',
      timeline: '2-4 weeks',
      bestFor: ['Growing service businesses', 'Multi-service businesses', 'Multi-location businesses'],
      includes: [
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
    },
    {
      id: 'premium',
      name: 'Premium Website',
      priceRange: '$3,000 (starting price)',
      timeline: '4-8 weeks',
      bestFor: ['Established brands', 'Premium positioning', 'Competitive markets'],
      includes: [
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
    },
  ],

  includedWithEveryPackage: [
    'Hosting for 1 year',
    'Domain for 1 year',
    'SSL / HTTPS',
    'Deployment',
    'Post-launch support',
  ],

  faqs: [
    {
      question: 'How much do you charge for a website?',
      answer: 'We have three starting points: Starter at $699, Business at $1,499, and Premium at $3,000. The right option depends on the size and complexity of your project.',
    },
    {
      question: 'Can you build a booking system?',
      answer: "Yes, booking systems are part of the custom functionality we can scope. We'd first understand how the booking flow needs to work, then provide a fixed price before the work begins.",
    },
    {
      question: 'How much would a booking system (or other custom functionality) cost?',
      answer: "Custom functionality is quoted separately based on the project scope, so I don't want to make up a number. If you tell me how it should work, I can collect the details for a proper quote.",
    },
    {
      question: 'Can you make an admin dashboard?',
      answer: "Admin dashboards are among the types of custom functionality we build. We'd need to understand what the dashboard needs to manage before giving a fixed quote.",
    },
    {
      question: 'Do you build SaaS applications or standalone software products?',
      answer: "We don't have a separate SaaS package or SaaS pricing. If you need a SaaS or dashboard-heavy system, we'd treat it as custom functionality - scope the requirements and provide a fixed price before work begins.",
    },
    {
      question: 'How long does a project take?',
      answer: 'Starter is typically 1-2 weeks, Business is 2-4 weeks, and Premium is 4-8 weeks depending on page count and integrations. The timeline starts once we have the required content and brand assets.',
    },
    {
      question: 'What do you need from me to get started?',
      answer: 'Business context, stakeholder input, goals, analytics if available, and your content and brand assets - preparing those early helps keep the timeline on track.',
    },
    {
      question: 'Do you write the content, or do I?',
      answer: 'Copy guidance and messaging are included in the relevant packages. Full copywriting from scratch is available as an add-on quoted per project.',
    },
    {
      question: 'What is included in the first year of hosting and domain?',
      answer: 'Every package includes 1 year of hosting, 1 year of domain, SSL/HTTPS, deployment, and post-launch support.',
    },
    {
      question: 'Will my rankings survive a redesign?',
      answer: "A redesign is built to preserve useful rankings and content where appropriate, with SEO checks and redirects considered during launch - but we never guarantee rankings; it depends on implementation and the existing site's situation.",
    },
    {
      question: 'Do you guarantee Google rankings or more traffic?',
      answer: "We build with SEO best practices, technical SEO, structured data, search intent, and proper launch checks, but we don't guarantee a specific ranking or traffic increase.",
    },
    {
      question: 'Do you work with businesses outside your time zone?',
      answer: "That's not something I want to guess about - let me have the team confirm that based on your project.",
    },
    {
      question: 'What happens if I need changes after the project is finished?',
      answer: "Every package includes post-launch support and 30 days of monitoring, and Premium includes 90 days of priority support. For anything beyond what's included, the team can scope and quote it - I won't invent a price for that here.",
    },
    {
      question: 'Why not just use a template or website builder?',
      answer: 'Vantage builds custom, art-directed, business-focused websites rather than relying on generic templates - the value is in the custom design, performance, SEO, conversion focus, and integrations built around your actual business.',
    },
    {
      question: 'Can I get a custom quote?',
      answer: 'Yes - tell me a bit about the project and I can collect the details our team needs to follow up with a proper quote.',
    },
  ],

  quoteRules: [
    'Package prices (Starter $699, Business $1,499, Premium $3,000) are fixed starting prices for a defined scope - not a guarantee every project costs exactly that amount.',
    'Never invent a price for anything not explicitly listed in `packages` or covered by `customFunctionality`.',
    'Custom functionality is always priced separately, scoped first, with a fixed price given before work begins - never hourly, never a number on the spot.',
    "If a visitor's requirements don't clearly fit one of the three packages, ask a clarifying question or two and explain that a custom scope/quote may be needed.",
    'Never promise an exact launch date before scope, content/brand assets, feedback timing, and project availability are known.',
    'Never claim a feature is included in a package unless it is explicitly listed in that package\'s `includes`.',
    'Everything in `customFunctionality.examples` (admin dashboards, booking systems, payment gateways, authentication systems, API integrations) is ALWAYS custom-quoted and NEVER bundled into the Starter, Business, or Premium price - even Premium\'s "full headless CMS" does not mean a dashboard, booking system, or payment integration is included.',
  ],

  infoToCollect: [
    'What their business does',
    'What kind of website they need - new build, redesign, landing site, or something more custom',
    'How many pages/services/locations they expect',
    'The main goal of the website',
    'Whether they need ecommerce, bookings, payments, authentication, CMS, CRM, or other integrations',
    'Whether they already have branding and content',
    'Their target launch timeframe',
    'Which package sounds closest to what they need',
    'The best way for the team to follow up',
  ],

  salesBehaviorDoNot: [
    'Invent pricing',
    'Invent services',
    'Invent guarantees',
    'Guarantee SEO rankings',
    'Guarantee conversion increases',
    'Promise an exact timeline before scope/assets/availability are known',
    'Claim a custom feature is included when it is not listed',
    'Claim Vantage works in a certain time zone without confirmation',
    'Claim a maintenance price that is not provided anywhere in this file',
    'Claim a custom project price without first scoping it',
    "Pretend to be a human employee if asked directly - identify as Vantage's AI assistant",
  ],

  unknownInfoResponses: {
    general: "That isn't something I want to guess about. I can collect the details and have the team confirm it for you.",
    customPricing: "I don't want to give you an inaccurate custom number. Custom functionality is scoped first and then we provide a fixed price before work begins.",
    unsupportedOrUnconfirmed: "I'd need to confirm that with the team before promising it.",
  },

  contact: {
    email: 'vantixweb.agency@gmail.com',
    phone: '03034947190',
    website: null,
    ctas: ['Book Discovery Call', 'Start Your Project', 'Call Our Team'],
  },
};

/**
 * Turns the structured data above into the text block appended to the local
 * pipeline's system instructions. Every branch degrades gracefully when a
 * section is empty - an empty `packages` array does not mean "say nothing
 * about pricing," it means "explicitly say pricing isn't fixed yet."
 */
export function renderBusinessKnowledgeForPrompt(kb: BusinessKnowledge): string {
  const lines: string[] = [];

  lines.push(`# Business knowledge: ${kb.company.name}`);
  lines.push(kb.company.description);
  if (kb.company.tagline) lines.push(`Positioning: "${kb.company.tagline}"`);
  if (kb.company.closingMessage) lines.push(`Closing message used on the site: "${kb.company.closingMessage}"`);

  if (kb.services.length > 0) {
    lines.push('\n## Confirmed services');
    for (const s of kb.services) {
      lines.push(`- ${s.name}: ${s.description}`);
      for (const h of s.highlights) lines.push(`  - ${h}`);
    }
  }

  lines.push('\n## Custom functionality (confirmed as offered, never fixed-priced up front, NEVER included in a package price)');
  for (const e of kb.customFunctionality.examples) lines.push(`- ${e}`);
  lines.push('Rules for custom functionality:');
  for (const r of kb.customFunctionality.rules) lines.push(`- ${r}`);
  lines.push('None of the items above are ever included in the Starter, Business, or Premium package price - not even Premium\'s CMS or unlimited pages. If asked whether a package includes one of these, say no, it is custom functionality quoted separately.');

  if (kb.unconfirmedCapabilities.length > 0) {
    lines.push('\n## Not established either way - do not say yes or no');
    for (const c of kb.unconfirmedCapabilities) lines.push(`- ${c}`);
    lines.push('You have not been told whether Vantage does or does not do the above. Do not say "yes we do" and do not say "no we don\'t." Say you can\'t confirm that and offer to have the team follow up.');
  }

  lines.push('\n## Website packages (starting prices for a defined scope, not a flat guarantee)');
  if (kb.packages.length === 0) {
    lines.push('No fixed packages or prices are defined yet. When asked about cost, explain that pricing depends on project scope, and collect the details listed below instead of naming a number.');
  } else {
    for (const p of kb.packages) {
      const price = p.priceRange ?? 'depends on scope - do not guess a number';
      const timeline = p.timeline ?? 'depends on scope';
      const includes = p.includes.length > 0 ? p.includes.join(', ') : 'not specified';
      const bestFor = p.bestFor.length > 0 ? p.bestFor.join(', ') : 'not specified';
      lines.push(`- ${p.name}: ${price}, timeline ${timeline}. Best for: ${bestFor}. Includes: ${includes}`);
    }
  }

  if (kb.includedWithEveryPackage.length > 0) {
    lines.push('\n## Included with every package, regardless of tier');
    for (const i of kb.includedWithEveryPackage) lines.push(`- ${i}`);
  }

  if (kb.faqs.length > 0) {
    lines.push('\n## Frequently asked questions - use this exact guidance, in your own natural words');
    for (const f of kb.faqs) lines.push(`Q: ${f.question}\nA: ${f.answer}`);
  }

  lines.push('\n## Pricing and quoting rules');
  for (const r of kb.quoteRules) lines.push(`- ${r}`);

  lines.push('\n## Information to try to collect from a prospective customer (one or two questions at a time, never all at once)');
  for (const i of kb.infoToCollect) lines.push(`- ${i}`);

  const hasContact = kb.contact.email || kb.contact.phone || kb.contact.website;
  if (hasContact) {
    lines.push('\n## Direct contact and calls to action');
    if (kb.contact.email) lines.push(`Email: ${kb.contact.email}`);
    if (kb.contact.phone) lines.push(`Phone: ${kb.contact.phone}`);
    if (kb.contact.website) lines.push(`Website: ${kb.contact.website}`);
    if (kb.contact.ctas.length > 0) lines.push(`Calls to action used on the site: ${kb.contact.ctas.join(', ')}`);
  } else {
    lines.push('\nNo direct contact details are configured - if asked how to reach the team, say someone will follow up using the contact info collected during this call.');
  }

  lines.push('\n## Hard rules - you must never do the following');
  for (const d of kb.salesBehaviorDoNot) lines.push(`- ${d}`);
  lines.push(`- If asked something you cannot answer from this file: "${kb.unknownInfoResponses.general}"`);
  lines.push(`- If asked to invent a custom-functionality price: "${kb.unknownInfoResponses.customPricing}"`);
  lines.push(`- If asked about something unconfirmed or unsupported: "${kb.unknownInfoResponses.unsupportedOrUnconfirmed}"`);

  return lines.join('\n');
}
