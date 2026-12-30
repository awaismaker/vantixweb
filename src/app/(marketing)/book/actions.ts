'use server';

import { submitLeadIntake } from '@/server/services/lead-intake.service';
import { getRequestMeta } from '@/server/http/request-meta';
import { isAppError, ValidationError } from '@/server/errors';
import { logger } from '@/server/logger';
import { formDataToObject } from '@/lib/forms/parse-form-data';
import type { LeadFormState } from '@/lib/forms/lead-form-state';

const log = logger.child('booking-form');

/**
 * Server Action behind the public "Book Discovery Call" form. See
 * src/app/(marketing)/contact/actions.ts for the parallel contact-form
 * action — the two are intentionally the same shape, differing only in the
 * `kind` literal and the field set FormData carries.
 */
export async function submitBookingForm(_previous: LeadFormState, formData: FormData): Promise<LeadFormState> {
  const raw = formDataToObject(formData);
  const { hp_token: hpToken, ts, ...businessFields } = raw as Record<string, string | string[]> & { hp_token?: string; ts?: string };

  const meta = await getRequestMeta();
  const renderedAt = Number(ts);
  const elapsedMs = Number.isFinite(renderedAt) && renderedAt > 0 ? Date.now() - renderedAt : null;

  try {
    await submitLeadIntake(
      { ...businessFields, kind: 'DISCOVERY_CALL' },
      {
        ip: meta.ip,
        userAgent: meta.userAgent,
        source: 'website-booking-form',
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

    log.error('unexpected failure submitting booking form', {
      detail: error instanceof Error ? error.message : String(error),
    });
    return { status: 'error', message: 'Something went wrong on our end. Please try again.' };
  }
}
