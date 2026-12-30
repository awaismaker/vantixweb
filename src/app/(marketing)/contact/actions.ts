'use server';

import { submitLeadIntake } from '@/server/services/lead-intake.service';
import { getRequestMeta } from '@/server/http/request-meta';
import { isAppError, ValidationError } from '@/server/errors';
import { logger } from '@/server/logger';
import { formDataToObject } from '@/lib/forms/parse-form-data';
import type { LeadFormState } from '@/lib/forms/lead-form-state';

const log = logger.child('contact-form');

/**
 * Server Action behind the public contact / "Start Your Project" form.
 *
 * Thin by design: everything that decides *whether* this is spam, *whether*
 * it is rate-limited and *what* gets emailed lives in
 * `submitLeadIntake` (src/server/services/lead-intake.service.ts). This
 * function's job is narrower — turn a FormData into the shape that service
 * expects, gather request metadata, and translate the result into the
 * `LeadFormState` the form renders.
 */
export async function submitContactForm(_previous: LeadFormState, formData: FormData): Promise<LeadFormState> {
  const raw = formDataToObject(formData);
  const { hp_token: hpToken, ts, ...businessFields } = raw as Record<string, string | string[]> & { hp_token?: string; ts?: string };

  const meta = await getRequestMeta();
  const renderedAt = Number(ts);
  const elapsedMs = Number.isFinite(renderedAt) && renderedAt > 0 ? Date.now() - renderedAt : null;

  try {
    await submitLeadIntake(
      { ...businessFields, kind: 'PROJECT_ENQUIRY' },
      {
        ip: meta.ip,
        userAgent: meta.userAgent,
        source: 'website-contact-form',
        honeypotFilled: Boolean(hpToken && String(hpToken).trim().length > 0),
        elapsedMs,
      },
    );

    return { status: 'sent' };
  } catch (error) {
    if (isAppError(error)) {
      return {
        status: 'error',
        message: error.toPublic().message,
        fieldErrors: error instanceof ValidationError ? error.fieldErrors : undefined,
      };
    }

    log.error('unexpected failure submitting contact form', {
      detail: error instanceof Error ? error.message : String(error),
    });
    return { status: 'error', message: 'Something went wrong on our end. Please try again.' };
  }
}
