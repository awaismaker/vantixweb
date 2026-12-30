'use client';

import { motion } from 'framer-motion';
import { Inbox, Download, ArrowRight } from 'lucide-react';
import { LinkButton } from '@/components/admin/ui/Button';
import { fadeInUp } from '@/components/admin/ui/motion';

/**
 * The executive overview header.
 *
 * `greeting` is computed server-side (see admin/page.tsx) from the server's
 * clock rather than the visitor's, which keeps this a plain string prop with
 * no hydration mismatch to guard against — the trade-off is a greeting that
 * occasionally disagrees with someone's actual local time zone, which is a
 * far smaller cost than a console warning on every dashboard load.
 */
export function WelcomeHeader({
  greeting,
  firstName,
  newToday,
  newThisWeek,
  conversionRate,
  canExport,
}: {
  greeting: string;
  firstName: string | null;
  newToday: number;
  newThisWeek: number;
  conversionRate: number;
  canExport: boolean;
}) {
  const summary =
    newThisWeek === 0
      ? "No new leads this week yet — you'll see them here the moment one arrives."
      : `${newThisWeek} new lead${newThisWeek === 1 ? '' : 's'} this week` +
        (newToday > 0 ? `, ${newToday} today` : '') +
        ` · ${conversionRate}% converting to won.`;

  return (
    <motion.div
      initial="hidden"
      animate="show"
      variants={fadeInUp}
      className="flex flex-wrap items-end justify-between gap-6"
    >
      <div>
        <p className="text-[0.8125rem] font-medium text-muted-2">{greeting}</p>
        <h2 className="mt-1 font-display text-[1.875rem] font-semibold tracking-[-0.035em] text-sheen">
          {firstName ? `Welcome back, ${firstName}.` : 'Welcome back.'}
        </h2>
        <p className="mt-2 max-w-xl text-[0.9375rem] leading-relaxed text-muted">{summary}</p>
      </div>

      <div className="flex shrink-0 items-center gap-2.5">
        <LinkButton href="/admin/leads" variant="secondary" leftIcon={<Inbox className="size-3.5" />} rightIcon={<ArrowRight className="size-3.5" />}>
          View inbox
        </LinkButton>
        {canExport && (
          <LinkButton href="/admin/leads/export?format=csv" variant="ghost" leftIcon={<Download className="size-3.5" />}>
            Export
          </LinkButton>
        )}
      </div>
    </motion.div>
  );
}
