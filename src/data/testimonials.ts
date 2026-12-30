/**
 * PLACEHOLDER CONTENT - READ BEFORE LAUNCH
 *
 * These quotes are illustrative examples written to demonstrate layout and
 * tone. The names, companies and results are fictional placeholders.
 * Publishing invented testimonials as real client feedback is deceptive and,
 * in most jurisdictions, unlawful advertising.
 *
 * Replace every entry below with a real, attributable quote you have written
 * permission to publish, or delete the Testimonials section until you have one.
 * The same applies to `result` - only publish figures you can evidence.
 */
export type Testimonial = {
  quote: string;
  name: string;
  role: string;
  company: string;
  /** The headline result for this engagement, shown as a chip on the card. */
  result?: string;
};

export const testimonials: Testimonial[] = [
  {
    quote:
      'The new site does the job two of our staff used to do. Bookings come in overnight and the schedule is full a fortnight out.',
    name: 'Dr. Elena Barros',
    role: 'Managing Partner',
    company: 'Northwind Dental',
    result: '+184% online bookings',
  },
  {
    quote:
      'We finally look like the studio we actually are. Clients arrive at the first meeting already sold on the standard.',
    name: 'Marcus Hale',
    role: 'Founder & Creative Director',
    company: 'Halcyon Interiors',
    result: '+41% average project value',
  },
  {
    quote:
      'Our ad spend did not change. Revenue did. The difference was a storefront that loads before people lose patience.',
    name: 'Priya Raman',
    role: 'Head of E-commerce',
    company: 'Auburn & Sage',
    result: '+58% conversion rate',
  },
  {
    quote:
      'They asked better questions than any agency we spoke to, then built exactly what those answers pointed at.',
    name: 'Tom Whitfield',
    role: 'Operations Director',
    company: 'Fixora',
    result: '-38% cost per lead',
  },
  {
    quote:
      'Restrained, credible, and quick. In our industry that combination is genuinely hard to find.',
    name: 'Susan Okafor',
    role: 'Principal',
    company: 'Optiby',
    result: '+77% consultations',
  },
  {
    quote:
      'For the first time our website explains the product as well as our engineers do. The sales cycle got shorter.',
    name: 'Daniel Kestrel',
    role: 'VP Marketing',
    company: 'Protech',
    result: '+112% demo requests',
  },
];
