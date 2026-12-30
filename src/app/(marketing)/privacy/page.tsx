import { createMetadata } from '@/lib/seo';
import { site } from '@/lib/site';
import { LegalDocument, type LegalSection } from '@/components/layout/LegalDocument';

export const metadata = createMetadata({
  title: 'Privacy Policy',
  description: `How ${site.name} collects, uses and protects the information you share with us through this website.`,
  path: '/privacy',
});

const sections: LegalSection[] = [
  {
    heading: 'Information we collect',
    paragraphs: [
      'We only collect what we need to reply to you and to understand how the site is used.',
    ],
    list: [
      'Information you give us: your name, email address, company, phone number, website URL and the details of your enquiry when you submit a form.',
      'Information collected automatically: pages viewed, approximate location derived from IP address, referring site, device type and browser — collected in aggregate through privacy-respecting analytics.',
      'We do not collect payment card details through this website.',
    ],
  },
  {
    heading: 'How we use it',
    paragraphs: ['Your information is used to:'],
    list: [
      'Respond to your enquiry and arrange a call.',
      'Prepare a proposal and, if you engage us, deliver the project.',
      'Improve the website by understanding which pages are useful.',
      'Send you occasional updates, but only if you have explicitly asked us to.',
    ],
  },
  {
    heading: 'Legal basis for processing',
    paragraphs: [
      'Where GDPR or UK GDPR applies, we process enquiry data on the basis of legitimate interest in responding to a business enquiry you initiated, and on the basis of contract performance once you engage us. Analytics are processed on the basis of consent where required.',
    ],
  },
  {
    heading: 'Who we share it with',
    paragraphs: [
      'We do not sell your information, and we do not share it for advertising purposes. We share it only with service providers who help us operate: our website host, our email provider, our analytics provider, and — if you engage us — the project management tools we use with clients. Each processes data on our instructions.',
    ],
  },
  {
    heading: 'Cookies and analytics',
    paragraphs: [
      'This website uses only the cookies necessary for it to function, plus analytics that record aggregate usage. We do not run advertising or cross-site tracking cookies. You can block cookies in your browser settings without losing access to any part of the site.',
    ],
  },
  {
    heading: 'How long we keep it',
    paragraphs: [
      'Enquiry data is kept for up to 24 months so we can pick up a conversation where it left off. Client project records are kept for as long as required for tax and contractual purposes, typically seven years. Aggregate analytics are retained for up to 26 months.',
    ],
  },
  {
    heading: 'Your rights',
    paragraphs: [
      'Depending on where you live you may have the right to access the information we hold about you, correct it, delete it, restrict or object to its processing, or receive a copy in a portable format. You also have the right to withdraw consent at any time and to complain to your data protection authority.',
      `To exercise any of these rights, email ${site.email}. We will respond within 30 days.`,
    ],
  },
  {
    heading: 'Security',
    paragraphs: [
      'The site is served over HTTPS, form submissions are transmitted encrypted, and access to enquiry data is limited to the people who need it. No system is perfectly secure, but we take reasonable technical and organisational measures to protect what you send us.',
    ],
  },
  {
    heading: "Children's privacy",
    paragraphs: [
      'This website is intended for business audiences and is not directed at children under 16. We do not knowingly collect information from children.',
    ],
  },
  {
    heading: 'Changes to this policy',
    paragraphs: [
      'If we change how we handle your information we will update this page and revise the date above. Material changes will be described at the top of the page.',
    ],
  },
  {
    heading: 'Contact',
    paragraphs: [
      `Questions about this policy can be sent to ${site.email}, addressed to ${site.legalName}.`,
    ],
  },
];

export default function PrivacyPage() {
  return (
    <LegalDocument
      eyebrow="Legal"
      title="Privacy Policy"
      updated="1 July 2026"
      intro="What we collect, why we collect it, and what you can ask us to do with it — in plain language."
      sections={sections}
    />
  );
}
