/**
 * Shared result shape for the two public lead-submission Server Actions
 * (contact and booking). Not server-only: this is returned *to* the client by
 * `useActionState`, so both the action and the hook that calls it need the
 * same type.
 *
 * Mirrors the shape Sprint 2's LoginForm/`requestMagicLink` established —
 * `{status:'idle'|'sent'|'error'}` — so the two form-submission patterns in
 * this codebase read the same way rather than each inventing its own result
 * shape.
 */
export type LeadFormState =
  | { status: 'idle' }
  | { status: 'sent' }
  | { status: 'error'; message: string; fieldErrors?: Record<string, string[]> };

export const initialLeadFormState: LeadFormState = { status: 'idle' };
