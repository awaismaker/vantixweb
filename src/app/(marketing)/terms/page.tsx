import { createMetadata } from '@/lib/seo';
import { site } from '@/lib/site';
import { LegalDocument, type LegalSection } from '@/components/layout/LegalDocument';

export const metadata = createMetadata({
  title: 'Terms & Conditions',
  description: `The terms that apply to using this website and to engaging ${site.name} for design and development work.`,
  path: '/terms',
});

const sections: LegalSection[] = [
  {
    heading: 'About these terms',
    paragraphs: [
      `These terms govern your use of this website and set out the general basis on which ${site.legalName} provides design and development services. Individual projects are governed by a separate written proposal and agreement, which takes precedence wherever it differs from this page.`,
    ],
  },
  {
    heading: 'Quotes and pricing',
    paragraphs: [
      'Package prices shown on this website are starting prices for a defined scope, not fixed quotes for every project. Your final price is confirmed in writing before work begins, based on the scope agreed during discovery.',
      'Custom functionality — including dashboards, authentication, booking systems, payment gateways, content management and API integrations — is quoted separately based on project scope.',
    ],
  },
  {
    heading: 'Payment',
    paragraphs: [
      'Unless your agreement says otherwise, projects are invoiced 50% on acceptance of the proposal and 50% on completion, before the site is deployed to your production domain. Invoices are payable within 14 days.',
      'Work may be paused on overdue invoices. Ongoing care plans are billed monthly in advance and can be cancelled with 30 days notice.',
    ],
  },
  {
    heading: 'Your responsibilities',
    paragraphs: ['To keep a project on schedule we need you to:'],
    list: [
      'Provide content, brand assets and access credentials by the agreed dates.',
      'Nominate one person with authority to approve work.',
      'Return feedback within five business days at each review stage.',
      'Confirm you hold the rights to any text, images, logos or fonts you supply.',
    ],
  },
  {
    heading: 'Revisions and scope',
    paragraphs: [
      'Each package includes the number of revision rounds stated on the Website Investment page. Revisions refine agreed work; requests that add new pages, features or a change of creative direction are new scope and are quoted before proceeding.',
    ],
  },
  {
    heading: 'Timelines',
    paragraphs: [
      'Published timelines assume content and feedback arrive on schedule. Delays in either shift the delivery date accordingly. We will tell you promptly if anything on our side is at risk.',
    ],
  },
  {
    heading: 'Intellectual property',
    paragraphs: [
      'On final payment you own the design deliverables and the custom code written for your project, along with your domain and content. You are free to take them to another developer at any time.',
      'We retain ownership of our underlying tools, reusable components and internal libraries, licensed to you perpetually as part of your site. Third-party software, fonts and services remain subject to their own licences, which we will identify.',
      'Unless you ask us not to, we may show the completed work in our portfolio and describe the results achieved.',
    ],
  },
  {
    heading: 'Hosting, domains and third-party services',
    paragraphs: [
      'Where a package includes hosting and a domain for one year, we cover those costs for twelve months from launch. After that you may continue with us at cost or transfer everything into your own accounts — the domain is registered in your name either way.',
      'We are not responsible for outages, price changes or policy changes at third-party providers, though we will help you resolve them.',
    ],
  },
  {
    heading: 'Warranty and support',
    paragraphs: [
      'We warrant that the site will function as agreed on current versions of major browsers for 30 days after launch, and we will fix defects reported in that window at no charge. Premium projects include 90 days of priority support.',
      'The warranty does not cover changes made by you or a third party, third-party service failures, or new requirements that emerge after launch.',
    ],
  },
  {
    heading: 'Results and performance',
    paragraphs: [
      'We build to a high technical standard and set measurable goals with you, but search rankings, traffic and conversion depend on factors outside our control — competition, market conditions, your pricing and your offer. Figures shown elsewhere on this site describe past projects and are not a promise of comparable results.',
    ],
  },
  {
    heading: 'Limitation of liability',
    paragraphs: [
      'To the extent permitted by law, our total liability arising from a project is limited to the fees you have paid us for that project. We are not liable for indirect or consequential losses, including lost profit, lost revenue or loss of data. Nothing in these terms excludes liability that cannot lawfully be excluded.',
    ],
  },
  {
    heading: 'Cancellation',
    paragraphs: [
      'Either party may end a project in writing. If you cancel, fees for work completed to that point remain payable and any deposit is non-refundable. We will hand over completed work in a usable form.',
    ],
  },
  {
    heading: 'Website use',
    paragraphs: [
      'The content on this website is provided for general information. You may not copy substantial portions of it, scrape it for training or resale, or use it in a way that misrepresents its origin.',
    ],
  },
  {
    heading: 'Governing law and contact',
    paragraphs: [
      'These terms are governed by the laws of the jurisdiction in which the studio is registered, and disputes are subject to its courts. Your project agreement may specify otherwise.',
      `Questions about these terms can be sent to ${site.email}.`,
    ],
  },
];

export default function TermsPage() {
  return (
    <LegalDocument
      eyebrow="Legal"
      title="Terms & Conditions"
      updated="1 July 2026"
      intro="How we work together: quotes, payment, scope, ownership and the limits of what we can promise."
      sections={sections}
    />
  );
}
