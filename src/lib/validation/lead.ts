import { z } from 'zod';

/**
 * Shared lead-submission validation.
 *
 * Deliberately NOT `server-only`. This is the one schema both the public forms
 * (client-side, for inline feedback) and the server (service layer, for the
 * only validation that actually matters) import - "client and server share
 * exactly the same validation" is true here because it is literally the same
 * object, not two rule sets kept in sync by hand.
 *
 * The option lists (budgets, services, project types, ...) live here too, for
 * the same reason: a <select> and its server-side allow-list drifting apart is
 * how a still-supported UI value starts failing validation.
 */

export const BUDGET_OPTIONS = [
  'Under $1,000',
  '$1,000 – $2,500',
  '$2,500 – $5,000',
  '$5,000 – $10,000',
  'Over $10,000',
  'Not sure yet',
] as const;

/** Rough midpoint per bracket, for pipeline-value estimates. Free text in, a number only ever shown as "estimated". */
export const BUDGET_MIDPOINTS: Record<(typeof BUDGET_OPTIONS)[number], number> = {
  'Under $1,000': 500,
  '$1,000 – $2,500': 1750,
  '$2,500 – $5,000': 3750,
  '$5,000 – $10,000': 7500,
  'Over $10,000': 12500,
  'Not sure yet': 0,
};

export const SERVICE_OPTIONS = [
  'New website',
  'Redesign',
  'SEO',
  'E-commerce',
  'Booking system',
  'Ongoing care',
] as const;

export const PROJECT_TYPE_OPTIONS = [
  'New website',
  'Redesign of an existing site',
  'E-commerce store',
  'Website with custom functionality',
  'Not sure — I want advice',
] as const;

export const TIME_WINDOW_OPTIONS = [
  'Morning (9am – 12pm)',
  'Early afternoon (12pm – 3pm)',
  'Late afternoon (3pm – 6pm)',
  'Evening (after 6pm)',
] as const;

export const TIMEZONE_OPTIONS = [
  'Pacific (PT)',
  'Mountain (MT)',
  'Central (CT)',
  'Eastern (ET)',
  'UK / Ireland (GMT/BST)',
  'Central Europe (CET)',
  'Other — I will note it below',
] as const;

/**
 * Loose but real phone validation: digits, spaces, parens, dashes, and an
 * optional leading +. Deliberately permissive on international formats — the
 * cost of rejecting a real number is worse than the cost of accepting a
 * slightly malformed one that a human sales rep will read anyway.
 */
const phonePattern = /^[+]?[\d\s().-]{7,20}$/;

const baseLeadSchema = z.object({
  name: z.string().trim().min(1, 'Please provide your name.').max(200),
  email: z.email('That email address does not look right.').max(320).toLowerCase(),
  company: z.string().trim().max(200).optional(),
});

export const projectEnquirySchema = baseLeadSchema.extend({
  kind: z.literal('PROJECT_ENQUIRY'),
  website: z.union([z.url('That does not look like a valid URL.'), z.literal('')]).optional(),
  // Free text, not the `BUDGET_OPTIONS` enum: the static contact form's <select>
  // still only ever sends one of those bracket strings (still valid — an enum
  // member is a valid string), but the chat-based intake captures whatever
  // figure the visitor actually said ("$1,500"), and forcing that into a
  // bracket would either reject a real answer or silently coerce it into
  // something the visitor didn't say.
  budget: z.string().trim().max(100).optional().or(z.literal('')),
  services: z.array(z.enum(SERVICE_OPTIONS)).max(SERVICE_OPTIONS.length).optional(),
  // Chat-intake-only fields, same reasoning as `budget` above — captured from
  // free-form conversation, not a dropdown, so stored verbatim rather than
  // coerced into an enum. Optional: the static contact form never sends these.
  projectType: z.string().trim().max(200).optional().or(z.literal('')),
  timeline: z.string().trim().max(200).optional().or(z.literal('')),
  packageName: z.string().trim().max(100).optional().or(z.literal('')),
  // Required and length-bound server-side, not just via the <textarea minlength>
  // attribute the form already carries — an attribute is a UX hint, not a gate.
  message: z
    .string()
    .trim()
    .min(20, 'Tell us a little more — twenty characters or so is enough to start.')
    .max(5000, 'That message is too long.'),
});

export const discoveryCallSchema = baseLeadSchema.extend({
  kind: z.literal('DISCOVERY_CALL'),
  phone: z.string().trim().regex(phonePattern, 'That phone number does not look right.').max(50).optional().or(z.literal('')),
  projectType: z.enum(PROJECT_TYPE_OPTIONS).optional().or(z.literal('')),
  preferredDate: z
    .iso.date('Please choose a valid date.')
    .refine((value) => {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      return new Date(value) >= today;
    }, 'Please choose a date that has not already passed.'),
  preferredWindow: z.enum(TIME_WINDOW_OPTIONS, 'Please choose a time window.'),
  timezone: z.enum(TIMEZONE_OPTIONS, 'Please choose your time zone.'),
  message: z.string().trim().max(5000).optional().or(z.literal('')),
});

export const leadInputSchema = z.discriminatedUnion('kind', [projectEnquirySchema, discoveryCallSchema]);

export type LeadInput = z.infer<typeof leadInputSchema>;
export type ProjectEnquiryInput = z.infer<typeof projectEnquirySchema>;
export type DiscoveryCallInput = z.infer<typeof discoveryCallSchema>;

/**
 * Anti-spam transport fields, carried alongside the business payload but never
 * persisted as lead columns — they exist purely to feed the spam-scoring
 * pipeline at the intake layer.
 */
export const spamGuardSchema = z.object({
  /** Honeypot. A real visitor never sees or fills this field; a bot filling every input does. */
  hpToken: z.string().optional().default(''),
  /** Client-side `Date.now()` at form mount, compared against server receipt time. */
  renderedAt: z.coerce.number().optional(),
});

export type SpamGuardInput = z.infer<typeof spamGuardSchema>;
