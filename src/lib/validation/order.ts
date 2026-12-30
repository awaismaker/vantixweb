import { z } from 'zod';
import {
  BUDGET_RANGES,
  DOMAIN_DURATIONS,
  ORDER_STATUSES,
  PLAN_DURATIONS,
  PLAN_TIERS,
  SERVICE_TYPES,
  TIMELINES,
} from '@/lib/orders';

/**
 * Validation shared by the public POST /api/orders endpoint and the admin
 * PATCH endpoint. The client form performs a lighter version of the same
 * checks for instant feedback; this is the boundary that actually matters.
 */

const optionalText = (max: number, message: string) =>
  z
    .string()
    .trim()
    .max(max, message)
    .optional()
    .transform((value) => (value && value.length > 0 ? value : null));

export const createOrderSchema = z
  .object({
    clientName: z
      .string()
      .trim()
      .min(2, 'Please enter your full name.')
      .max(120, 'Name is too long.'),
    clientEmail: z
      .string()
      .trim()
      .toLowerCase()
      .min(1, 'Please enter your email address.')
      .max(200, 'Email is too long.')
      .email('Enter a valid email address.'),
    clientPhone: optionalText(40, 'Phone number is too long.'),
    companyName: optionalText(120, 'Company name is too long.'),
    serviceType: z.enum(SERVICE_TYPES),
    plan: z.enum(PLAN_TIERS).optional(),
    /** Hosting/billing term for the chosen plan. */
    planDuration: z.enum(PLAN_DURATIONS).optional(),
    /** Domain registration term for the chosen plan. */
    domainDuration: z.enum(DOMAIN_DURATIONS).optional(),
    /**
     * Legacy field: payloads from before the plan/duration change still send a
     * dollar bracket, and existing rows still display it. New submissions send
     * plan + planDuration instead.
     */
    budgetRange: z.enum(BUDGET_RANGES).optional(),
    timeline: z.enum(TIMELINES),
    projectDetails: z
      .string()
      .trim()
      .min(30, 'Tell us a little more — at least 30 characters helps us scope properly.')
      .max(5_000, 'Project brief is too long (5,000 characters maximum).'),
    /** Honeypot: rendered off-screen, so only a bot fills it. */
    website: z.string().max(200).optional(),
  })
  .superRefine((value, ctx) => {
    // Either the new plan + duration pair, or a legacy budget bracket.
    if (value.plan === undefined && value.budgetRange === undefined) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['plan'],
        message: 'Select a plan.',
      });
    }
    if (value.plan !== undefined && value.planDuration === undefined) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['planDuration'],
        message: 'Select a hosting duration.',
      });
    }
    if (value.plan !== undefined && value.domainDuration === undefined) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['domainDuration'],
        message: 'Select a domain duration.',
      });
    }
  });

export type CreateOrderInput = z.infer<typeof createOrderSchema>;

export const updateOrderSchema = z
  .object({
    status: z.enum(ORDER_STATUSES).optional(),
    adminNotes: z
      .string()
      .max(8_000, 'Notes are too long (8,000 characters maximum).')
      .nullable()
      .optional(),
  })
  .refine((value) => value.status !== undefined || value.adminNotes !== undefined, {
    message: 'Provide a status or admin notes to update.',
  });

export type UpdateOrderInput = z.infer<typeof updateOrderSchema>;

/** Flatten Zod issues into the `{ field: message }` shape the forms render. */
export function fieldErrorsFromZod(error: z.ZodError): Record<string, string> {
  const fieldErrors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join('.') || 'form';
    if (!fieldErrors[key]) fieldErrors[key] = issue.message;
  }
  return fieldErrors;
}
