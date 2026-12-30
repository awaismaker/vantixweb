'use client';

import { useActionState } from 'react';
import { initialLeadFormState, type LeadFormState } from '@/lib/forms/lead-form-state';

/**
 * Thin wrapper around `useActionState` shared by both public forms.
 *
 * Replaces Sprint 1's `useFormSubmit`, which posted JSON to `/api/contact`
 * with `fetch` from the client. That endpoint is now a thin compatibility
 * shim (see src/app/api/contact/route.ts) rather than the primary path: both
 * forms call a Server Action directly, which gets Next's built-in same-origin
 * check on the request for free and removes a client-side fetch/JSON-parsing
 * layer that had nothing left to do once the action exists.
 */
export function useLeadFormAction(action: (state: LeadFormState, formData: FormData) => Promise<LeadFormState>) {
  const [state, formAction, isPending] = useActionState(action, initialLeadFormState);
  return { state, formAction, isPending };
}
