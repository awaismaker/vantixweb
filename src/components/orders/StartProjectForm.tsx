'use client';

import { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  AudioLines,
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  Globe2,
  Layers3,
  Loader2,
  Mail,
  PenTool,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import {
  DOMAIN_DURATIONS,
  PLAN_DURATIONS,
  PLAN_TIERS,
  SERVICE_TYPES,
  TIMELINES,
  formatPkr,
  orderPlanTotal,
  type ProjectOrder,
  type ServiceType,
} from '@/lib/orders';
import { site } from '@/lib/site';
import { addTrackedOrderId, requestOpenTracker } from '@/lib/order-tracking';
import { cn } from '@/lib/utils';

type FormData = {
  serviceType: ServiceType | '';
  plan: string;
  planDuration: string;
  domainDuration: string;
  timeline: string;
  projectDetails: string;
  clientName: string;
  clientEmail: string;
  clientPhone: string;
  companyName: string;
  website: string;
};

const EMPTY_FORM: FormData = {
  serviceType: '',
  plan: '',
  planDuration: '',
  domainDuration: '',
  timeline: '',
  projectDetails: '',
  clientName: '',
  clientEmail: '',
  clientPhone: '',
  companyName: '',
  website: '',
};

const STEPS = [
  { label: 'Service', description: 'What are we building?' },
  { label: 'Scope', description: 'Plan, timing and the brief' },
  { label: 'Details', description: 'How we reach you' },
] as const;

const SERVICE_META: Record<ServiceType, { icon: LucideIcon; blurb: string }> = {
  'Custom Website': {
    icon: Globe2,
    blurb: 'A bespoke marketing site built around your brand and your buyers.',
  },
  'Full-Stack Web App': {
    icon: Layers3,
    blurb: 'Portals, dashboards, auth and database-backed product flows.',
  },
  'AI Voice Agent': {
    icon: AudioLines,
    blurb: 'A 24/7 voice assistant that qualifies leads and books calls.',
  },
  'UI/UX Redesign': {
    icon: PenTool,
    blurb: 'Sharper journeys, clearer hierarchy, a modern visual system.',
  },
  'E-Commerce': {
    icon: ShoppingBag,
    blurb: 'A storefront designed to turn browsing into repeat buying.',
  },
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateStep(step: number, data: FormData): Record<string, string> {
  const errors: Record<string, string> = {};

  if (step === 0) {
    if (!data.serviceType) errors.serviceType = 'Choose the service that fits your project.';
  }

  if (step === 1) {
    if (!data.plan) errors.plan = 'Select the plan that fits your project.';
    if (!data.planDuration) errors.planDuration = 'Select a hosting duration.';
    if (!data.domainDuration) errors.domainDuration = 'Select a domain duration.';
    if (!data.timeline) errors.timeline = 'Select a target timeline.';
    if (data.projectDetails.trim().length < 30) {
      errors.projectDetails = 'Give us at least 30 characters so we can scope this properly.';
    }
  }

  if (step === 2) {
    if (data.clientName.trim().length < 2) errors.clientName = 'Please enter your full name.';
    if (!EMAIL_PATTERN.test(data.clientEmail.trim())) errors.clientEmail = 'Enter a valid email address.';
    const digits = data.clientPhone.replace(/\D/g, '');
    if (data.clientPhone.trim() && digits.length < 7) {
      errors.clientPhone = 'Enter a valid phone or WhatsApp number.';
    }
  }

  return errors;
}

function stepForField(field: string): number {
  if (field === 'serviceType') return 0;
  if (
    field === 'plan' ||
    field === 'planDuration' ||
    field === 'domainDuration' ||
    field === 'timeline' ||
    field === 'projectDetails'
  ) {
    return 1;
  }
  return 2;
}

export function StartProjectForm() {
  const [step, setStep] = useState(0);
  const [data, setData] = useState<FormData>(EMPTY_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [confirmation, setConfirmation] = useState<ProjectOrder | null>(null);
  const [copied, setCopied] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);

  const progress = useMemo(() => ((step + 1) / STEPS.length) * 100, [step]);
  const planTotal = useMemo(
    () => orderPlanTotal(data.plan, data.planDuration, data.domainDuration),
    [data.plan, data.planDuration, data.domainDuration],
  );

  function update<K extends keyof FormData>(key: K, value: FormData[K]) {
    setData((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
    setSubmitError(null);
  }

  function focusStep() {
    window.requestAnimationFrame(() => headingRef.current?.focus());
  }

  function goNext() {
    const nextErrors = validateStep(step, data);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
    setStep((s) => Math.min(s + 1, STEPS.length - 1));
    focusStep();
  }

  function goBack() {
    setErrors({});
    setStep((s) => Math.max(s - 1, 0));
    focusStep();
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setSubmitError(null);

    const allErrors = {
      ...validateStep(0, data),
      ...validateStep(1, data),
      ...validateStep(2, data),
    };
    if (Object.keys(allErrors).length > 0) {
      setErrors(allErrors);
      const first = Object.keys(allErrors)[0];
      if (first) {
        setStep(stepForField(first));
        focusStep();
      }
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });

      const payload = (await response.json().catch(() => null)) as
        | { ok?: boolean; order?: ProjectOrder; error?: string; fieldErrors?: Record<string, string> }
        | null;

      if (!response.ok || !payload?.order) {
        const serverFields = payload?.fieldErrors ?? {};
        if (Object.keys(serverFields).length > 0) {
          setErrors(serverFields);
          const first = Object.keys(serverFields)[0];
          if (first) {
            setStep(stepForField(first));
            focusStep();
          }
        }
        setSubmitError(payload?.error ?? 'Something went wrong saving your brief. Please try again.');
        return;
      }

      addTrackedOrderId(payload.order.id);
      setConfirmation(payload.order);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch {
      setSubmitError('We could not reach the server. Check your connection and try again.');
    } finally {
      setLoading(false);
    }
  }

  async function copyReference() {
    if (!confirmation) return;
    try {
      await navigator.clipboard.writeText(confirmation.id);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      /* Clipboard access can be denied; the reference is visible regardless. */
    }
  }

  if (confirmation) {
    return <OrderConfirmation order={confirmation} copied={copied} onCopy={copyReference} />;
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="relative overflow-hidden rounded-[1.75rem] border border-line bg-[linear-gradient(158deg,rgba(255,255,255,0.058)_0%,rgba(255,255,255,0.018)_46%,rgba(255,255,255,0.006)_100%)] shadow-card backdrop-blur-xl"
    >
      <span
        aria-hidden
        className="pointer-events-none absolute inset-x-10 top-0 h-px bg-[linear-gradient(to_right,transparent,rgba(255,255,255,0.28),transparent)]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -right-24 -top-24 size-72 rounded-full bg-accent/12 blur-[90px]"
      />

      {/* Stepper */}
      <div className="relative border-b border-line px-5 py-6 sm:px-8">
        <div className="flex items-center justify-between gap-3">
          <p className="text-[0.6875rem] font-medium uppercase tracking-[0.2em] text-muted-2 sm:hidden">
            Step {step + 1} of {STEPS.length}
          </p>
          <p className="hidden text-[0.6875rem] font-medium uppercase tracking-[0.2em] text-muted-2 sm:block">
            Project intake · 3 quick steps
          </p>
          <span className="inline-flex items-center gap-1.5 text-[0.75rem] text-muted-2">
            <ShieldCheck aria-hidden className="size-3.5 text-emerald-400" />
            Private &amp; no obligation
          </span>
        </div>

        <ol className="mt-5 hidden items-center gap-3 sm:flex">
          {STEPS.map((item, index) => {
            const complete = index < step;
            const current = index === step;
            return (
              <li key={item.label} className="flex flex-1 items-center gap-3">
                <span
                  className={cn(
                    'grid size-8 shrink-0 place-items-center rounded-full border text-[0.75rem] font-semibold transition-colors duration-300',
                    complete && 'border-accent bg-accent text-ink',
                    current && 'border-accent/60 bg-accent/12 text-accent',
                    !complete && !current && 'border-line-2 bg-white/[0.02] text-muted-2',
                  )}
                >
                  {complete ? <Check aria-hidden className="size-4" /> : `0${index + 1}`}
                </span>
                <span className="min-w-0">
                  <span className={cn('block text-[0.8125rem] font-medium', current || complete ? 'text-bone' : 'text-muted')}>
                    {item.label}
                  </span>
                  <span className="hidden truncate text-[0.6875rem] text-muted-2 lg:block">{item.description}</span>
                </span>
                {index < STEPS.length - 1 && (
                  <span aria-hidden className="ml-auto hidden h-px flex-1 bg-line-2 sm:block" />
                )}
              </li>
            );
          })}
        </ol>

        <div className="mt-4 h-0.5 w-full overflow-hidden rounded-full bg-line sm:mt-5">
          <div
            className="h-full rounded-full bg-gradient-to-r from-accent to-accent-2 transition-[width] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      <div className="relative px-5 py-7 sm:px-8 sm:py-9">
        <h2
          ref={headingRef}
          tabIndex={-1}
          className="font-display text-[1.375rem] font-semibold tracking-[-0.03em] text-bone outline-none sm:text-[1.5rem]"
        >
          {step === 0 && 'What can we build for you?'}
          {step === 1 && 'Shape the scope.'}
          {step === 2 && 'Where should we send the proposal?'}
        </h2>
        <p className="mt-2 max-w-xl text-[0.875rem] leading-relaxed text-muted sm:text-[0.9375rem]">
          {step === 0 && 'Pick the closest fit. We will refine the details together on the kickoff call.'}
          {step === 1 && 'A realistic plan and timeline help us respond with a focused proposal, not a generic deck.'}
          {step === 2 && 'We reply within one business day with next steps and a short discovery-call link.'}
        </p>

        <div className="mt-7">
          {step === 0 && (
            <div role="radiogroup" aria-label="Service type" className="grid gap-3 sm:grid-cols-2">
              {SERVICE_TYPES.map((service) => {
                const meta = SERVICE_META[service];
                const Icon = meta.icon;
                const selected = data.serviceType === service;
                return (
                  <button
                    key={service}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => update('serviceType', service)}
                    className={cn(
                      'group relative flex min-h-[7.5rem] flex-col items-start gap-3 rounded-2xl border p-4 text-left transition-all duration-300',
                      'hover:-translate-y-0.5 hover:border-line-2 hover:bg-white/[0.04]',
                      selected
                        ? 'border-accent/70 bg-accent/[0.08] shadow-[0_0_0_1px_rgba(254,119,67,0.18),0_18px_40px_-24px_rgba(254,119,67,0.5)]'
                        : 'border-line bg-white/[0.02]',
                    )}
                  >
                    <span className="flex w-full items-start justify-between gap-3">
                      <span
                        className={cn(
                          'grid size-9 place-items-center rounded-xl border transition-colors',
                          selected
                            ? 'border-accent/40 bg-accent text-ink'
                            : 'border-line-2 bg-white/[0.04] text-muted group-hover:text-bone',
                        )}
                      >
                        <Icon aria-hidden className="size-4" />
                      </span>
                      <span
                        className={cn(
                          'grid size-5 place-items-center rounded-full border transition-all',
                          selected ? 'border-accent bg-accent text-ink' : 'border-line-2 text-transparent',
                        )}
                      >
                        <Check aria-hidden className="size-3" />
                      </span>
                    </span>
                    <span>
                      <span className="block text-[0.9375rem] font-medium text-bone">{service}</span>
                      <span className="mt-1 block text-[0.8125rem] leading-relaxed text-muted">{meta.blurb}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {step === 1 && (
            <div className="space-y-7">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div className="sm:col-span-2 lg:col-span-1">
                  <SelectField
                    label="Plan"
                    name="plan"
                    value={data.plan}
                    onChange={(value) => update('plan', value)}
                    options={PLAN_TIERS}
                    placeholder="Select a plan…"
                    error={errors.plan}
                    hint="Pick the closest tier. We will confirm the fit on the call."
                    required
                  />
                </div>
                <SelectField
                  label="Duration"
                  name="planDuration"
                  value={data.planDuration}
                  onChange={(value) => update('planDuration', value)}
                  options={PLAN_DURATIONS}
                  placeholder="Select a duration…"
                  error={errors.planDuration}
                  hint="Hosting and billing term for the plan."
                  required
                />
                <SelectField
                  label="Domain Duration"
                  name="domainDuration"
                  value={data.domainDuration}
                  onChange={(value) => update('domainDuration', value)}
                  options={DOMAIN_DURATIONS}
                  placeholder="Select a domain duration…"
                  error={errors.domainDuration}
                  hint="Domain registration term for the plan."
                  required
                />
              </div>

              <div
                aria-live="polite"
                className="flex min-h-[8.5rem] items-center rounded-2xl border border-line bg-white/[0.02] px-4 py-3.5 sm:min-h-[5.25rem]"
              >
                {planTotal !== null ? (
                  <div className="flex w-full flex-wrap items-center justify-between gap-x-4 gap-y-1.5">
                    <div className="min-w-0">
                      <p className="text-[0.6875rem] font-medium uppercase tracking-[0.16em] text-muted-2">
                        Plan total
                      </p>
                      <p className="mt-1 text-[0.8125rem] leading-relaxed text-muted">
                        {data.plan} · {data.planDuration} hosting + {data.domainDuration} domain
                      </p>
                    </div>
                    <p className="font-display text-[1.5rem] font-semibold tracking-[-0.03em] text-bone tabular-nums">
                      {formatPkr(planTotal)}
                    </p>
                  </div>
                ) : (
                  <p className="flex items-start gap-2.5 text-[0.8125rem] leading-relaxed text-muted-2">
                    <Sparkles aria-hidden className="mt-0.5 size-4 shrink-0 text-accent/70" />
                    <span>
                      Choose a plan, hosting duration and domain duration to see the exact plan total in PKR.
                    </span>
                  </p>
                )}
              </div>

              <fieldset>
                <legend className="text-[0.8125rem] font-medium text-bone">
                  Target timeline <span className="text-accent">*</span>
                </legend>
                <div className="mt-3 flex flex-wrap gap-2.5">
                  {TIMELINES.map((timeline) => {
                    const selected = data.timeline === timeline;
                    return (
                      <button
                        key={timeline}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => update('timeline', timeline)}
                        className={cn(
                          'inline-flex h-10 items-center gap-2 rounded-full border px-4 text-[0.875rem] transition-all duration-300',
                          selected
                            ? 'border-accent/60 bg-accent/12 text-bone shadow-[0_0_0_1px_rgba(254,119,67,0.14)]'
                            : 'border-line bg-white/[0.02] text-muted hover:border-line-2 hover:text-bone',
                        )}
                      >
                        {selected && <Check aria-hidden className="size-3.5 text-accent" />}
                        {timeline}
                      </button>
                    );
                  })}
                </div>
                {errors.timeline && <FieldError>{errors.timeline}</FieldError>}
              </fieldset>

              <div>
                <div className="flex items-end justify-between gap-4">
                  <label htmlFor="projectDetails" className="text-[0.8125rem] font-medium text-bone">
                    Project brief <span className="text-accent">*</span>
                  </label>
                  <span
                    className={cn(
                      'text-[0.6875rem] tabular-nums',
                      data.projectDetails.length > 0 && data.projectDetails.trim().length < 30
                        ? 'text-amber-300'
                        : 'text-muted-2',
                    )}
                  >
                    {data.projectDetails.trim().length}/30 min
                  </span>
                </div>
                <textarea
                  id="projectDetails"
                  name="projectDetails"
                  rows={6}
                  value={data.projectDetails}
                  onChange={(event) => update('projectDetails', event.target.value)}
                  placeholder="What are you building, who is it for, and what does success look like? Mention any must-have features, current site, or links to references."
                  aria-invalid={Boolean(errors.projectDetails)}
                  aria-describedby={errors.projectDetails ? 'projectDetails-error' : undefined}
                  className={cn(controlClass, 'mt-2 min-h-40 resize-y')}
                />
                {errors.projectDetails && <FieldError id="projectDetails-error">{errors.projectDetails}</FieldError>}
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-5">
              <div className="grid gap-5 sm:grid-cols-2">
                <TextField
                  label="Full name"
                  name="clientName"
                  autoComplete="name"
                  placeholder="Jordan Ellis"
                  value={data.clientName}
                  onChange={(value) => update('clientName', value)}
                  error={errors.clientName}
                  required
                />
                <TextField
                  label="Email address"
                  name="clientEmail"
                  type="email"
                  autoComplete="email"
                  placeholder="jordan@company.com"
                  value={data.clientEmail}
                  onChange={(value) => update('clientEmail', value)}
                  error={errors.clientEmail}
                  required
                />
                <TextField
                  label="Phone / WhatsApp"
                  name="clientPhone"
                  type="tel"
                  autoComplete="tel"
                  placeholder="0300 1234567"
                  value={data.clientPhone}
                  onChange={(value) => update('clientPhone', value)}
                  error={errors.clientPhone}
                  hint="Optional — for a faster back-and-forth."
                />
                <TextField
                  label="Company / brand"
                  name="companyName"
                  autoComplete="organization"
                  placeholder="Northwind Studio"
                  value={data.companyName}
                  onChange={(value) => update('companyName', value)}
                  error={errors.companyName}
                  hint="Optional."
                />
              </div>

              {/* Honeypot: off-screen, not announced, not tabbable. */}
              <div aria-hidden className="pointer-events-none absolute -left-[9999px] top-auto h-px w-px overflow-hidden">
                <label htmlFor="website">Website</label>
                <input
                  id="website"
                  name="website"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={data.website}
                  onChange={(event) => update('website', event.target.value)}
                />
              </div>

              <div className="rounded-2xl border border-line bg-white/[0.02] px-4 py-3.5">
                <div className="flex items-start gap-3">
                  <Sparkles aria-hidden className="mt-0.5 size-4 shrink-0 text-accent" />
                  <p className="text-[0.8125rem] leading-relaxed text-muted">
                    By submitting, you agree to be contacted about this project. We never share your details, and
                    there is no commitment until a scope and proposal are signed.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {submitError && (
          <div
            role="alert"
            className="mt-6 rounded-xl border border-rose-400/25 bg-rose-400/[0.07] px-4 py-3 text-[0.8125rem] leading-relaxed text-rose-200"
          >
            {submitError}
          </div>
        )}

        <div className="mt-8 flex flex-col-reverse gap-3 border-t border-line pt-6 sm:flex-row sm:items-center sm:justify-between">
          {step > 0 ? (
            <button
              type="button"
              onClick={goBack}
              disabled={loading}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-line px-5 text-[0.875rem] font-medium text-muted transition-colors hover:border-line-2 hover:text-bone disabled:opacity-50"
            >
              <ArrowLeft aria-hidden className="size-4" />
              Back
            </button>
          ) : (
            <p className="hidden items-center gap-2 text-[0.75rem] text-muted-2 sm:flex">
              <Mail aria-hidden className="size-3.5" />
              Takes about 2 minutes
            </p>
          )}

          {step < STEPS.length - 1 ? (
            <button
              type="button"
              onClick={goNext}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-accent px-6 text-[0.875rem] font-semibold text-ink shadow-[0_10px_30px_-10px_rgba(254,119,67,0.65)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-accent/90 hover:shadow-[0_16px_38px_-10px_rgba(254,119,67,0.75)]"
            >
              Continue
              <ArrowRight aria-hidden className="size-4" />
            </button>
          ) : (
            <button
              type="submit"
              disabled={loading}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-accent px-6 text-[0.875rem] font-semibold text-ink shadow-[0_10px_30px_-10px_rgba(254,119,67,0.65)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-accent/90 hover:shadow-[0_16px_38px_-10px_rgba(254,119,67,0.75)] disabled:pointer-events-none disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 aria-hidden className="size-4 animate-spin" />
                  Sending your brief…
                </>
              ) : (
                <>
                  Submit project brief
                  <ArrowRight aria-hidden className="size-4" />
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </form>
  );
}

const controlClass =
  'w-full rounded-xl border border-line bg-white/[0.025] px-4 py-3 text-[0.9375rem] text-bone ' +
  'placeholder:text-muted-2 transition-[border-color,background-color] duration-300 ' +
  'hover:border-line-2 focus:border-accent/60 focus:bg-white/[0.045] focus:outline-none';

function FieldError({ children, id }: { children: React.ReactNode; id?: string }) {
  return (
    <p id={id} className="mt-2 text-[0.75rem] leading-relaxed text-rose-300">
      {children}
    </p>
  );
}

function TextField({
  label,
  name,
  value,
  onChange,
  placeholder,
  error,
  hint,
  type = 'text',
  required = false,
  autoComplete,
}: {
  label: string;
  name: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  error?: string;
  hint?: string;
  type?: string;
  required?: boolean;
  autoComplete?: string;
}) {
  return (
    <div>
      <label htmlFor={name} className="text-[0.8125rem] font-medium text-bone">
        {label}
        {required && <span className="ml-1 text-accent">*</span>}
      </label>
      <input
        id={name}
        name={name}
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        autoComplete={autoComplete}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${name}-error` : hint ? `${name}-hint` : undefined}
        className={cn(controlClass, 'mt-2', error && 'border-rose-400/50 focus:border-rose-400/70')}
      />
      {error ? (
        <FieldError id={`${name}-error`}>{error}</FieldError>
      ) : hint ? (
        <p id={`${name}-hint`} className="mt-2 text-[0.75rem] text-muted-2">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

function SelectField({
  label,
  name,
  value,
  onChange,
  options,
  placeholder,
  error,
  hint,
  required = false,
}: {
  label: string;
  name: string;
  value: string;
  onChange: (value: string) => void;
  options: readonly string[];
  placeholder: string;
  error?: string;
  hint?: string;
  required?: boolean;
}) {
  return (
    <div>
      <label htmlFor={name} className="text-[0.8125rem] font-medium text-bone">
        {label}
        {required && <span className="ml-1 text-accent">*</span>}
      </label>
      <div className="relative mt-2">
        <select
          id={name}
          name={name}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${name}-error` : hint ? `${name}-hint` : undefined}
          className={cn(
            controlClass,
            'appearance-none pr-10',
            !value && 'text-muted-2',
            error && 'border-rose-400/50 focus:border-rose-400/70',
          )}
        >
          <option value="" disabled>
            {placeholder}
          </option>
          {options.map((option) => (
            <option key={option} value={option} className="bg-ink-2 text-bone">
              {option}
            </option>
          ))}
        </select>
        <ChevronDown
          aria-hidden
          className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-2"
        />
      </div>
      {error ? (
        <FieldError id={`${name}-error`}>{error}</FieldError>
      ) : hint ? (
        <p id={`${name}-hint`} className="mt-2 text-[0.75rem] text-muted-2">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

/** Confirmation facts for a placed order, including its exact plan total when available. */
function summaryRows(order: ProjectOrder): [string, string][] {
  const rows: [string, string][] = [
    ['Service', order.serviceType],
    ['Plan', order.plan ?? order.budgetRange ?? '—'],
    ['Hosting duration', order.planDuration ?? '—'],
    ['Domain duration', order.domainDuration ?? '—'],
    ['Timeline', order.timeline],
  ];
  const total = orderPlanTotal(order.plan, order.planDuration, order.domainDuration);
  if (total !== null) rows.push(['Plan total', formatPkr(total)]);
  return rows;
}

function OrderConfirmation({
  order,
  copied,
  onCopy,
}: {
  order: ProjectOrder;
  copied: boolean;
  onCopy: () => void;
}) {
  return (
    <div className="relative overflow-hidden rounded-[1.75rem] border border-accent/25 bg-[linear-gradient(158deg,rgba(254,119,67,0.10)_0%,rgba(255,255,255,0.025)_46%,rgba(255,255,255,0.006)_100%)] p-6 shadow-card backdrop-blur-xl sm:p-9">
      <span
        aria-hidden
        className="pointer-events-none absolute inset-x-10 top-0 h-px bg-[linear-gradient(to_right,transparent,rgba(255,255,255,0.3),transparent)]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -right-20 -top-20 size-64 rounded-full bg-accent/20 blur-[80px]"
      />

      <div className="relative flex flex-col items-start gap-5 sm:flex-row sm:items-center">
        <span className="grid size-14 shrink-0 place-items-center rounded-2xl border border-accent/35 bg-accent/12 text-accent">
          <CheckCircle2 aria-hidden className="size-7" />
        </span>
        <div>
          <p className="text-[0.6875rem] font-medium uppercase tracking-[0.22em] text-accent">Brief received</p>
          <h2 className="mt-1 font-display text-[1.75rem] font-semibold tracking-[-0.035em] text-bone sm:text-[2rem]">
            You&apos;re on the board.
          </h2>
          <p className="mt-1.5 text-[0.9375rem] leading-relaxed text-muted">
            Thanks, {order.clientName.split(' ')[0]}. Your project brief is saved and the studio has been notified.
          </p>
        </div>
      </div>

      <div className="relative mt-7 rounded-2xl border border-line bg-ink/50 p-4 sm:p-5">
        <p className="text-[0.6875rem] uppercase tracking-[0.18em] text-muted-2">Your order reference</p>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <p className="font-display text-[2rem] font-semibold tracking-[-0.03em] text-sheen tabular-nums">{order.id}</p>
          <button
            type="button"
            onClick={onCopy}
            className="inline-flex h-8 items-center gap-1.5 rounded-full border border-line px-3 text-[0.75rem] text-muted transition-colors hover:border-accent/40 hover:text-bone"
          >
            {copied ? <Check aria-hidden className="size-3.5 text-emerald-400" /> : <Copy aria-hidden className="size-3.5" />}
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>
        <p className="mt-2 text-[0.75rem] text-muted-2">
          Keep this reference handy — quote it in any email about the project.
        </p>
      </div>

      <dl className="relative mt-5 grid gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
        {summaryRows(order).map(([label, value]) => (
          <div key={label} className="bg-ink-2/80 px-4 py-4">
            <dt className="text-[0.625rem] uppercase tracking-[0.16em] text-muted-2">{label}</dt>
            <dd className="mt-1.5 text-[0.875rem] font-medium text-bone">{value}</dd>
          </div>
        ))}
      </dl>

      <div className="relative mt-7">
        <h3 className="text-[0.8125rem] font-semibold uppercase tracking-[0.16em] text-muted-2">What happens next</h3>
        <ol className="mt-4 space-y-3.5">
          {[
            'We review your brief and flag anything we need clarified.',
            'Within one business day you receive a reply with next steps and a discovery-call link.',
            'After the call you get a fixed scope, timeline and proposal.',
          ].map((item, index) => (
            <li key={item} className="flex items-start gap-3">
              <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full border border-accent/30 bg-accent/10 font-display text-[0.6875rem] font-semibold text-accent">
                {index + 1}
              </span>
              <p className="text-[0.875rem] leading-relaxed text-muted">{item}</p>
            </li>
          ))}
        </ol>
      </div>

      <div className="relative mt-8 flex flex-col gap-3 border-t border-line pt-6 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[0.8125rem] text-muted">
          Questions?{' '}
          <a href={`mailto:${site.email}`} className="text-accent underline decoration-accent/40 underline-offset-4">
            {site.email}
          </a>{' '}
          or{' '}
          <a href={`tel:${site.phoneHref}`} className="text-accent underline decoration-accent/40 underline-offset-4">
            {site.phone}
          </a>
        </p>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={requestOpenTracker}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-full border border-accent/40 bg-accent/10 px-5 text-[0.8125rem] font-semibold text-accent transition-colors hover:bg-accent/15"
          >
            <Sparkles aria-hidden className="size-3.5" />
            Track live status
          </button>
          <Link
            href="/"
            className="inline-flex h-10 items-center justify-center rounded-full border border-line px-5 text-[0.8125rem] font-medium text-muted transition-colors hover:border-line-2 hover:text-bone"
          >
            Back to home
          </Link>
          <Link
            href="/work"
            className="inline-flex h-10 items-center justify-center gap-2 rounded-full bg-accent px-5 text-[0.8125rem] font-semibold text-ink transition-colors hover:bg-accent/90"
          >
            See our work
            <ArrowRight aria-hidden className="size-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
