'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Check } from 'lucide-react';
import {
  DEFAULT_DOMAIN_YEARS,
  DEFAULT_HOSTING_YEARS,
  DOMAIN_DURATIONS,
  HOSTING_DURATIONS,
  calculatePlanTotal,
  type DomainYears,
  type HostingYears,
  type Plan,
} from '@/data/plans';
import { cn, pad } from '@/lib/utils';
import { GlassCard } from './GlassCard';
import { CountUp } from './CountUp';

function formatPkr(value: number) {
  return `PKR ${value.toLocaleString('en-US')}`;
}

function formatYears(years: number) {
  return `${years} ${years === 1 ? 'Year' : 'Years'}`;
}

/**
 * The unified plan card: a website build and its hosting/domain in one.
 * Hosting (1/2/4 years) and domain (1/2/3/5/10 years) are chosen
 * independently, updating the total, term summary and selected-duration note
 * in place. Feature lists are split into "Website build" and "Hosting &
 * infrastructure" groups since a merged plan has both kinds now, whereas
 * the old build-only `PricingCard` only ever needed one list.
 */
export function PlanCard({
  plan,
  index,
}: {
  plan: Plan;
  index: number;
  onStart?: () => void;
}) {
  const [hostingYears, setHostingYears] = useState<HostingYears>(DEFAULT_HOSTING_YEARS);
  const [domainYears, setDomainYears] = useState<DomainYears>(DEFAULT_DOMAIN_YEARS);
  const totalPrice = calculatePlanTotal(plan, hostingYears, domainYears);
  const hostingLabel = formatYears(hostingYears);
  const domainLabel = formatYears(domainYears);

  return (
    <GlassCard
      emphasis={plan.highlighted}
      className={cn(
        'h-full',
        plan.highlighted &&
          'border-accent/35 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.1),0_2px_4px_-2px_rgba(0,0,0,0.5),0_30px_70px_-30px_rgba(254,119,67,0.3),0_60px_120px_-50px_rgba(254,119,67,0.28)] lg:-translate-y-5',
      )}
    >
      {plan.highlighted && (
        <span
          aria-hidden
          className="absolute inset-x-0 top-0 z-20 h-[2px] bg-[linear-gradient(to_right,transparent,#FE7743,transparent)]"
        />
      )}

      <div className="flex h-full flex-col p-8 sm:p-9">
        <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
          <h3 className="whitespace-nowrap font-display text-[1.3125rem] font-semibold tracking-[-0.03em] text-bone">
            {plan.name}
          </h3>
          {plan.highlighted ? (
            <span className="ml-auto shrink-0 rounded-full border border-accent/35 bg-accent/12 px-3 py-1 text-[0.625rem] font-medium uppercase tracking-[0.16em] text-accent">
              {plan.badgeLabel ?? 'Most chosen'}
            </span>
          ) : (
            <span className="shrink-0 font-mono text-[0.6875rem] tracking-[0.18em] text-muted-2 tnum">
              {pad(index + 1)}
            </span>
          )}
        </div>

        {/* Duration selectors — hosting and domain are priced independently. */}
        <div className="mt-6 space-y-4">
          <div>
            <span
              id={`${plan.id}-hosting-duration`}
              className="block text-[0.6875rem] font-medium uppercase tracking-[0.2em] text-muted-2"
            >
              Hosting Duration
            </span>
            <div
              role="group"
              aria-labelledby={`${plan.id}-hosting-duration`}
              className="mt-2 grid grid-cols-3 gap-1 rounded-full border border-line bg-white/[0.03] p-1 min-[1400px]:gap-0.5"
            >
              {HOSTING_DURATIONS.map((years) => {
                const selected = years === hostingYears;
                return (
                  <button
                    key={years}
                    type="button"
                    onClick={() => setHostingYears(years)}
                    aria-pressed={selected}
                    className={cn(
                      'min-w-0 whitespace-nowrap rounded-full px-0.5 py-1.5 text-center text-[0.625rem] font-medium tracking-[-0.01em] transition-colors duration-300 min-[1100px]:text-[0.6875rem]',
                      selected ? 'bg-accent text-ink' : 'text-muted hover:text-bone',
                    )}
                  >
                    {formatYears(years)}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <span
              id={`${plan.id}-domain-duration`}
              className="block text-[0.6875rem] font-medium uppercase tracking-[0.2em] text-muted-2"
            >
              Domain Duration
            </span>
            <div
              role="group"
              aria-labelledby={`${plan.id}-domain-duration`}
              className="mt-2 grid grid-cols-6 gap-1 rounded-[1.25rem] border border-line bg-white/[0.03] p-1 min-[1400px]:grid-cols-5 min-[1400px]:gap-0.5 min-[1400px]:rounded-full"
            >
              {DOMAIN_DURATIONS.map((years) => {
                const selected = years === domainYears;
                return (
                  <button
                    key={years}
                    type="button"
                    onClick={() => setDomainYears(years)}
                    aria-pressed={selected}
                    className={cn(
                      'min-w-0 whitespace-nowrap rounded-full px-0.5 py-1.5 text-center text-[0.625rem] font-medium tracking-[-0.01em] transition-colors duration-300 min-[1100px]:text-[0.6875rem] min-[1400px]:col-span-1',
                      years <= 3 ? 'col-span-2' : 'col-span-3',
                      selected ? 'bg-accent text-ink' : 'text-muted hover:text-bone',
                    )}
                  >
                    {formatYears(years)}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="mt-7">
          <span className="block text-[0.6875rem] uppercase tracking-[0.2em] text-muted-2">
            Total for{' '}
            <span className="whitespace-nowrap">{hostingLabel} Hosting</span>{' '}
            + <span className="whitespace-nowrap">{domainLabel} Domain</span>
          </span>
          <CountUp
            value={formatPkr(totalPrice)}
            duration={1.2}
            className="mt-2 block font-display text-[2.5rem] font-semibold leading-none tracking-[-0.05em] text-bone"
          />
        </div>

        <p className="mt-4 border-t border-line pt-4 text-[0.8125rem] leading-relaxed text-muted-2">
          Selected term:{' '}
          <span className="whitespace-nowrap">{hostingLabel} Web Hosting</span>{' '}
          +{' '}
          <span className="whitespace-nowrap">
            {domainLabel} {plan.domainTermLabel ?? 'Domain'}.
          </span>
        </p>

        <dl className="mt-6 space-y-1.5 border-t border-line pt-5 text-[0.8125rem]">
          <div className="flex justify-between gap-4">
            <dt className="text-muted-2">Timeline</dt>
            <dd className="text-right text-bone/80">{plan.timeline}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-muted-2">Best for</dt>
            <dd className="max-w-[62%] text-right text-bone/80">{plan.bestFor}</dd>
          </div>
        </dl>

        <Link
          href="/start-project"
          className={cn(
            'mt-7 inline-flex w-full items-center justify-center rounded-full px-6 py-3.5 text-base font-medium transition-all shadow-md',
            plan.highlighted
              ? 'bg-accent hover:bg-accent/90 text-ink shadow-[0_0_25px_rgba(254,119,67,0.35)]'
              : 'bg-white/[0.06] hover:bg-white/[0.1] text-bone border border-line',
          )}
        >
          Start Your Project
        </Link>

        <div className="mt-8 border-t border-line pt-7">
          <h4 className="text-[0.6875rem] font-medium uppercase tracking-[0.2em] text-muted-2">Website build</h4>
          <ul className="mt-5 space-y-3">
            {plan.websiteFeatures.map((f) => (
              <li key={f} className="flex items-start gap-3 text-[0.9375rem] leading-snug text-bone/85">
                <Check aria-hidden className="mt-[0.2rem] size-3.5 shrink-0 text-accent" />
                {f}
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-7 border-t border-line pt-7">
          <h4 className="text-[0.6875rem] font-medium uppercase tracking-[0.2em] text-muted-2">
            Hosting &amp; infrastructure
          </h4>
          <ul className="mt-5 space-y-3">
            {plan.hostingFeatures.map((f) => (
              <li key={f} className="flex items-start gap-3 text-[0.9375rem] leading-snug text-bone/85">
                <Check aria-hidden className="mt-[0.2rem] size-3.5 shrink-0 text-accent" />
                {f}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </GlassCard>
  );
}