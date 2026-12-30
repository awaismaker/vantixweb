'use client';

import { CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Field, Input, Textarea, Select } from './fields';
import { SpamGuardFields } from './SpamGuardFields';
import { useLeadFormAction } from './useLeadFormAction';
import { submitBookingForm } from '@/app/(marketing)/book/actions';
import { PROJECT_TYPE_OPTIONS, TIME_WINDOW_OPTIONS, TIMEZONE_OPTIONS } from '@/lib/validation/lead';

export function BookingForm() {
  const { state, formAction, isPending } = useLeadFormAction(submitBookingForm);

  if (state.status === 'sent') {
    return (
      <div
        role="status"
        className="rounded-[1.5rem] border border-accent/30 bg-accent/[0.07] p-10 text-center"
      >
        <CheckCircle2 aria-hidden className="mx-auto size-8 text-accent" />
        <h2 className="mt-5 font-display text-[1.5rem] font-semibold tracking-[-0.03em] text-bone">
          Request received.
        </h2>
        <p className="mx-auto mt-3 max-w-md text-[0.9375rem] leading-relaxed text-muted">
          We will confirm a time by email within one business day, along with a short agenda so the
          call is useful rather than exploratory.
        </p>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-7">
      <SpamGuardFields />

      <div className="grid gap-6 sm:grid-cols-2">
        <Field label="Your name" required>
          {(id) => <Input id={id} name="name" required autoComplete="name" placeholder="Jane Whitfield" />}
        </Field>
        <Field label="Email" required>
          {(id) => (
            <Input id={id} name="email" type="email" required autoComplete="email" placeholder="jane@company.com" />
          )}
        </Field>
        <Field label="Company">
          {(id) => <Input id={id} name="company" autoComplete="organization" placeholder="Company name" />}
        </Field>
        <Field label="Phone" hint="Optional — only used if email bounces.">
          {(id) => <Input id={id} name="phone" type="tel" autoComplete="tel" placeholder="0300 1234567" />}
        </Field>
      </div>

      <Field label="What kind of project is it?" required>
        {(id) => (
          <Select id={id} name="projectType" required defaultValue="">
            <option value="" disabled>
              Select one
            </option>
            {PROJECT_TYPE_OPTIONS.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </Select>
        )}
      </Field>

      <div className="grid gap-6 sm:grid-cols-3">
        <Field label="Preferred date" required>
          {(id) => <Input id={id} name="preferredDate" type="date" required />}
        </Field>
        <Field label="Preferred window" required>
          {(id) => (
            <Select id={id} name="preferredWindow" required defaultValue="">
              <option value="" disabled>
                Select
              </option>
              {TIME_WINDOW_OPTIONS.map((w) => (
                <option key={w} value={w}>
                  {w}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label="Your time zone" required>
          {(id) => (
            <Select id={id} name="timezone" required defaultValue="">
              <option value="" disabled>
                Select
              </option>
              {TIMEZONE_OPTIONS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </Select>
          )}
        </Field>
      </div>

      <Field
        label="Anything we should read first?"
        hint="A sentence or two is plenty. The more context you give, the more useful the call."
      >
        {(id) => (
          <Textarea
            id={id}
            name="message"
            placeholder="We are a roofing contractor buying shared leads and want to generate our own instead…"
          />
        )}
      </Field>

      {state.status === 'error' && (
        <p role="alert" className="flex items-start gap-2.5 text-[0.875rem] text-accent">
          <AlertCircle aria-hidden className="mt-0.5 size-4 shrink-0" />
          {state.message}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-5 pt-1">
        <Button type="submit" size="lg" disabled={isPending} withArrow={!isPending}>
          {isPending ? (
            <span className="inline-flex items-center gap-2">
              <Loader2 aria-hidden className="size-4 animate-spin" />
              Requesting…
            </span>
          ) : (
            'Request this time'
          )}
        </Button>
        <p className="text-[0.8125rem] text-muted-2">30 minutes · No obligation · No sales script</p>
      </div>
    </form>
  );
}
