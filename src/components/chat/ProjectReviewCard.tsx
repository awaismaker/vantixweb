'use client';

import { AlertCircle, CheckCircle2, Loader2, Pencil } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * Structured draft the chat has gathered so far. Kept separate from the
 * plain-text ChatMessage list (see ./types.ts) — this is not a chat bubble,
 * it is a live form rendered inline in the conversation, editable up until
 * the moment it is actually submitted.
 */
export type ProjectDraft = {
  name: string;
  email: string;
  company: string;
  projectType: string;
  requirements: string;
  timeline: string;
  budget: string;
  packageName: string;
};

export const EMPTY_PROJECT_DRAFT: ProjectDraft = {
  name: '',
  email: '',
  company: '',
  projectType: '',
  requirements: '',
  timeline: '',
  budget: '',
  packageName: '',
};

export type ProjectSubmissionState =
  | { status: 'idle' }
  | { status: 'submitting' }
  | { status: 'submitted'; leadId: string }
  | { status: 'error'; message: string };

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Mirrors the server-side floor in src/lib/validation/lead.ts's projectEnquirySchema — kept in sync deliberately, not imported, since that module isn't safe for a client bundle. */
const MIN_REQUIREMENTS_LENGTH = 20;

export function isDraftReadyToSubmit(draft: ProjectDraft): boolean {
  return (
    draft.name.trim().length > 0 &&
    EMAIL_PATTERN.test(draft.email.trim()) &&
    draft.requirements.trim().length >= MIN_REQUIREMENTS_LENGTH
  );
}

function fieldClassName(hasError?: boolean) {
  return cn(
    'w-full rounded-lg border bg-ink px-3 py-2 text-[0.875rem] text-bone placeholder:text-muted-2 focus:outline-none',
    hasError ? 'border-red-400/40 focus:border-red-400/60' : 'border-line focus:border-line-2',
  );
}

function EditableField({
  label,
  value,
  placeholder,
  onChange,
  type = 'text',
  disabled,
  error,
}: {
  label: string;
  value: string;
  placeholder: string;
  onChange: (value: string) => void;
  type?: string;
  disabled: boolean;
  error?: string;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-[0.6875rem] font-medium uppercase tracking-[0.08em] text-muted-2">{label}</span>
      <input
        type={type}
        value={value}
        placeholder={placeholder}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        className={fieldClassName(Boolean(error))}
      />
      {error && <span className="mt-1 block text-[0.75rem] text-red-300">{error}</span>}
    </label>
  );
}

/**
 * Inline "review before you submit" card — the answer to the brief's
 * requirement that a visitor be able to correct anything before it becomes a
 * real Lead. Every field is directly editable here rather than requiring a
 * trip back through chat, since that is the more reliable way to fix a small
 * local model's occasional mis-extraction anyway.
 */
export function ProjectReviewCard({
  draft,
  onChange,
  submission,
  onSubmit,
}: {
  draft: ProjectDraft;
  onChange: (next: ProjectDraft) => void;
  submission: ProjectSubmissionState;
  onSubmit: () => void;
}) {
  const isSubmitting = submission.status === 'submitting';
  const isSubmitted = submission.status === 'submitted';
  const disabled = isSubmitting || isSubmitted;

  const emailValid = EMAIL_PATTERN.test(draft.email.trim());
  const requirementsValid = draft.requirements.trim().length >= MIN_REQUIREMENTS_LENGTH;
  const canSubmit = draft.name.trim().length > 0 && emailValid && requirementsValid && !disabled;

  const set = (key: keyof ProjectDraft) => (value: string) => onChange({ ...draft, [key]: value });

  if (isSubmitted) {
    return (
      <div className="mx-auto w-full max-w-2xl rounded-2xl border border-accent/30 bg-accent/[0.07] p-5">
        <div className="flex items-center gap-2.5 text-bone">
          <CheckCircle2 aria-hidden className="size-5 shrink-0 text-accent" />
          <p className="text-[0.9375rem] font-medium">Project request submitted</p>
        </div>
        <p className="mt-2 text-[0.8125rem] text-muted">
          We&rsquo;ll follow up at {draft.email} shortly. Reference #{submission.leadId.slice(-8)}.
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-2xl rounded-2xl border border-line-2 bg-ink-3 p-5">
      <div className="mb-4 flex items-center gap-2 text-bone">
        <Pencil aria-hidden className="size-4 shrink-0 text-accent-2" />
        <p className="text-[0.9375rem] font-medium">Project request — review before you submit</p>
      </div>

      <div className="grid gap-3.5 sm:grid-cols-2">
        <EditableField label="Name" value={draft.name} placeholder="Your name" onChange={set('name')} disabled={disabled} />
        <EditableField label="Company" value={draft.company} placeholder="Company (optional)" onChange={set('company')} disabled={disabled} />
        <EditableField
          label="Email"
          value={draft.email}
          placeholder="you@company.com"
          type="email"
          onChange={set('email')}
          disabled={disabled}
          error={draft.email.trim() && !emailValid ? 'That email address does not look right.' : undefined}
        />
        <EditableField label="Project type" value={draft.projectType} placeholder="e.g. Dental website" onChange={set('projectType')} disabled={disabled} />
        <EditableField label="Package" value={draft.packageName} placeholder="If known (optional)" onChange={set('packageName')} disabled={disabled} />
        <EditableField label="Budget" value={draft.budget} placeholder="e.g. $1,500" onChange={set('budget')} disabled={disabled} />
        <EditableField label="Timeline" value={draft.timeline} placeholder="e.g. 2–4 weeks" onChange={set('timeline')} disabled={disabled} />
      </div>

      <label className="mt-3.5 block">
        <span className="mb-1 block text-[0.6875rem] font-medium uppercase tracking-[0.08em] text-muted-2">Requirements</span>
        <textarea
          value={draft.requirements}
          placeholder="What the visitor needs built"
          disabled={disabled}
          onChange={(e) => onChange({ ...draft, requirements: e.target.value })}
          rows={3}
          className={cn(fieldClassName(Boolean(draft.requirements.trim() && !requirementsValid)), 'resize-none')}
        />
        {draft.requirements.trim() && !requirementsValid && (
          <span className="mt-1 block text-[0.75rem] text-red-300">Tell us a little more — twenty characters or so is enough.</span>
        )}
      </label>

      {submission.status === 'error' && (
        <p role="alert" className="mt-3.5 flex items-start gap-2 text-[0.8125rem] text-red-300">
          <AlertCircle aria-hidden className="mt-0.5 size-4 shrink-0" />
          {submission.message}
        </p>
      )}

      <div className="mt-4 flex items-center gap-3">
        <button
          type="button"
          onClick={onSubmit}
          disabled={!canSubmit}
          className="inline-flex items-center gap-2 rounded-full bg-[linear-gradient(180deg,#ff9764_0%,#fe7743_46%,#ee6531_100%)] px-5 py-2.5 text-[0.875rem] font-medium text-ink shadow-btn transition-shadow hover:shadow-btn-hover disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none"
        >
          {isSubmitting ? (
            <>
              <Loader2 aria-hidden className="size-4 animate-spin" />
              Submitting…
            </>
          ) : (
            'Submit Project Request'
          )}
        </button>
        <p className="text-[0.8125rem] text-muted-2">You can edit anything above first.</p>
      </div>
    </div>
  );
}
