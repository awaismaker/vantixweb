'use client';

import { CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Field, Input, Textarea, Select, CheckboxPills } from './fields';
import { SpamGuardFields } from './SpamGuardFields';
import { useLeadFormAction } from './useLeadFormAction';
import { submitContactForm } from '@/app/(marketing)/contact/actions';
import { BUDGET_OPTIONS, SERVICE_OPTIONS } from '@/lib/validation/lead';
import { site } from '@/lib/site';

export function ContactForm() {
  const { state, formAction, isPending } = useLeadFormAction(submitContactForm);

  if (state.status === 'sent') {
    return (
      <div
        role="status"
        className="rounded-[1.5rem] border border-accent/30 bg-accent/[0.07] p-10 text-center"
      >
        <CheckCircle2 aria-hidden className="mx-auto size-8 text-accent" />
        <h2 className="mt-5 font-display text-[1.5rem] font-semibold tracking-[-0.03em] text-bone">
          Thank you — that came through.
        </h2>
        <p className="mx-auto mt-3 max-w-md text-[0.9375rem] leading-relaxed text-muted">
          We read every enquiry ourselves and reply within one business day, usually sooner. If it is
          urgent, email <a href={`mailto:${site.email}`} className="text-accent underline decoration-accent/40 underline-offset-4">{site.email}</a>{' '}
          or call <a href={`tel:${site.phoneHref}`} className="text-accent underline decoration-accent/40 underline-offset-4">{site.phone}</a> and put &ldquo;urgent&rdquo; in the subject line.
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
        <Field label="Current website" hint="Leave blank if you do not have one yet.">
          {(id) => <Input id={id} name="website" type="url" inputMode="url" placeholder="https://" />}
        </Field>
      </div>

      <CheckboxPills legend="What do you need? (select any)" name="services" options={[...SERVICE_OPTIONS]} />

      <Field label="Approximate budget">
        {(id) => (
          <Select id={id} name="budget" defaultValue="">
            <option value="" disabled>
              Select a range
            </option>
            {BUDGET_OPTIONS.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </Select>
        )}
      </Field>

      <Field
        label="Tell us about the project"
        required
        hint="What does your business do, who are your customers, and what is the website failing to do today?"
      >
        {(id) => (
          <Textarea
            id={id}
            name="message"
            required
            minLength={20}
            placeholder="We run a five-location dental group and our booking flow loses most people on mobile…"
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
              Sending…
            </span>
          ) : (
            'Send enquiry'
          )}
        </Button>
        <p className="text-[0.8125rem] text-muted-2">We reply within one business day.</p>
      </div>
    </form>
  );
}
