import Link from 'next/link';
import { Check } from 'lucide-react';
import type { Package } from '@/data/pricing';
import { cn, pad } from '@/lib/utils';
import { GlassCard } from './GlassCard';
import { CountUp } from './CountUp';

function formatPkr(value: number) {
  return `PKR ${value.toLocaleString('en-US')}`;
}

const DEFAULT_FOOTNOTE = 'Plus hosting and a domain for one year, SSL, deployment and post-launch support.';

/**
 * The one pricing-card layout used everywhere a `Package` is sold — extracted
 * from `Investment.tsx` (which originally inlined this per build package) so
 * the redesign packages can render through the identical markup instead of a
 * second, drifting copy of ~90 lines of JSX. `ctaLabel`/`footnote` are the
 * only things that ever differ between a from-scratch build and a redesign;
 * everything else about the card is shared.
 */
export function PricingCard({
  pkg,
  index,
  ctaLabel = 'Start Your Project',
}: {
  pkg: Package;
  index: number;
  onStart?: () => void;
  ctaLabel?: string;
}) {
  return (
    <GlassCard
      emphasis={pkg.highlighted}
      className={cn(
        'h-full',
        pkg.highlighted &&
          'border-accent/35 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.1),0_2px_4px_-2px_rgba(0,0,0,0.5),0_30px_70px_-30px_rgba(254,119,67,0.3),0_60px_120px_-50px_rgba(254,119,67,0.28)] lg:-translate-y-5',
      )}
    >
      {/* Accent capline on the recommended tier */}
      {pkg.highlighted && (
        <span
          aria-hidden
          className="absolute inset-x-0 top-0 z-20 h-[2px] bg-[linear-gradient(to_right,transparent,#FE7743,transparent)]"
        />
      )}

      <div className="flex h-full flex-col p-8 sm:p-9">
        <div className="flex items-start justify-between gap-4">
          <h3 className="font-display text-[1.3125rem] font-semibold tracking-[-0.03em] text-bone">{pkg.name}</h3>
          {pkg.highlighted ? (
            <span className="shrink-0 rounded-full border border-accent/35 bg-accent/12 px-3 py-1 text-[0.625rem] font-medium uppercase tracking-[0.16em] text-accent">
              {pkg.badgeLabel ?? 'Most chosen'}
            </span>
          ) : (
            <span className="shrink-0 font-mono text-[0.6875rem] tracking-[0.18em] text-muted-2 tnum">
              {pad(index + 1)}
            </span>
          )}
        </div>

        <p className="mt-3 text-[0.9375rem] leading-[1.6] text-muted">{pkg.summary}</p>

        {/* Price: small label, large tabular figure. The figure is the
            thing being compared across three cards, so it gets the
            largest type in the card by a clear margin. */}
        <div className="mt-8">
          <span className="block text-[0.6875rem] uppercase tracking-[0.2em] text-muted-2">Starting at</span>
          {/* The price is the one figure every visitor is here to
              read — counting it is the rare case where animating a
              number genuinely directs attention. */}
          <CountUp
            value={formatPkr(pkg.priceValue)}
            duration={1.5}
            className="mt-2 block font-display text-[2.75rem] font-semibold leading-none tracking-[-0.05em] text-bone"
          />
        </div>

        <dl className="mt-6 space-y-1.5 border-t border-line pt-5 text-[0.8125rem]">
          <div className="flex justify-between gap-4">
            <dt className="text-muted-2">Timeline</dt>
            <dd className="text-right text-bone/80">{pkg.timeline}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-muted-2">Best for</dt>
            <dd className="max-w-[62%] text-right text-bone/80">{pkg.bestFor}</dd>
          </div>
        </dl>

        <Link
          href="/start-project"
          className={cn(
            'mt-7 inline-flex w-full items-center justify-center rounded-full px-6 py-3.5 text-base font-medium transition-all shadow-md',
            pkg.highlighted
              ? 'bg-accent hover:bg-accent/90 text-ink shadow-[0_0_25px_rgba(254,119,67,0.35)]'
              : 'bg-white/[0.06] hover:bg-white/[0.1] text-bone border border-line',
          )}
        >
          {ctaLabel}
        </Link>

        <div className="mt-8 border-t border-line pt-7">
          <h4 className="text-[0.6875rem] font-medium uppercase tracking-[0.2em] text-muted-2">{pkg.name} includes</h4>
          <ul className="mt-5 space-y-3">
            {pkg.features.map((f) => (
              <li key={f} className="flex items-start gap-3 text-[0.9375rem] leading-snug text-bone/85">
                <Check aria-hidden className="mt-[0.2rem] size-3.5 shrink-0 text-accent" />
                {f}
              </li>
            ))}
          </ul>

          {/* Compact restatement — present for completeness, but
              visually subordinate to the band above. */}
          <p className="mt-6 border-t border-line pt-5 text-[0.8125rem] leading-relaxed text-muted-2">
            {pkg.footnote ?? DEFAULT_FOOTNOTE}
          </p>
        </div>
      </div>
    </GlassCard>
  );
}