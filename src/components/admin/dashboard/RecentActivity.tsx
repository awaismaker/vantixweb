'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import type { LeadEventType } from '@/generated/prisma/enums';
import { EVENT_ICONS } from '@/components/admin/leads/Timeline';
import { EVENT_LABELS } from '@/lib/leads';
import { EmptyState } from '@/components/admin/ui/EmptyState';
import { staggerContainer, fadeInUp } from '@/components/admin/ui/motion';
import { Activity } from 'lucide-react';

export type ActivityEvent = {
  id: string;
  type: LeadEventType;
  leadId: string;
  createdAt: Date | string;
  /** Null when the event's lead no longer exists (orphaned event). */
  lead?: { id: string; name: string } | null;
};

const relativeFormatter = new Intl.RelativeTimeFormat('en-US', { numeric: 'auto' });
const dayFormatter = new Intl.DateTimeFormat('en-US', { month: 'long', day: 'numeric' });

function asDate(value: Date | string): Date {
  return value instanceof Date ? value : new Date(value);
}

function relativeTime(value: Date | string): string {
  const date = asDate(value);
  const diffMs = date.getTime() - Date.now();
  const diffMinutes = Math.round(diffMs / 60_000);
  if (Math.abs(diffMinutes) < 1) return 'just now';
  if (Math.abs(diffMinutes) < 60) return relativeFormatter.format(diffMinutes, 'minute');
  const diffHours = Math.round(diffMinutes / 60);
  if (Math.abs(diffHours) < 24) return relativeFormatter.format(diffHours, 'hour');
  return relativeFormatter.format(Math.round(diffHours / 24), 'day');
}

function dayLabel(value: Date | string): string {
  const date = asDate(value);
  const today = new Date();
  const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const startOfDay = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const diffDays = Math.round((startOfToday.getTime() - startOfDay.getTime()) / 86_400_000);
  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  return dayFormatter.format(date);
}

/** The dashboard's activity feed — the same events every lead's own timeline shows, grouped across the whole pipeline by day. */
export function RecentActivity({ events }: { events: ActivityEvent[] }) {
  if (events.length === 0) {
    return <EmptyState icon={Activity} title="No activity yet" description="Every status change, note and assignment will show up here." compact />;
  }

  const groups = new Map<string, ActivityEvent[]>();
  for (const event of events) {
    const key = dayLabel(event.createdAt);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(event);
  }

  return (
    <motion.div variants={staggerContainer} initial="hidden" animate="show" className="px-2 py-2">
      {[...groups.entries()].map(([day, dayEvents]) => (
        <div key={day} className="mb-1">
          <p className="px-4 pb-1 pt-3 text-[0.6875rem] font-medium uppercase tracking-[0.14em] text-muted-2">{day}</p>
          {dayEvents.map((event) => {
            const Icon = EVENT_ICONS[event.type] ?? Activity;
            const lead = event.lead ?? null;
            const leadName = lead?.name ?? 'Unknown lead';
            const rowClass =
              'group flex items-center gap-3 rounded-xl px-4 py-2.5 text-[0.8125rem] transition-colors hover:bg-white/[0.03]';
            const content = (
              <>
                <span className="grid size-8 shrink-0 place-items-center rounded-full border border-line bg-ink-2 text-muted transition-colors group-hover:border-accent/30 group-hover:text-accent">
                  <Icon aria-hidden className="size-3.5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="truncate font-medium text-bone group-hover:text-accent">{leadName}</span>
                  <span className="ml-1.5 text-muted">{EVENT_LABELS[event.type] ?? event.type}</span>
                </span>
                <span className="shrink-0 text-[0.75rem] text-muted-2 tnum">{relativeTime(event.createdAt)}</span>
              </>
            );

            return (
              <motion.div key={event.id} variants={fadeInUp}>
                {lead ? (
                  <Link href={`/admin/leads/${lead.id}`} className={rowClass}>
                    {content}
                  </Link>
                ) : (
                  <div className={rowClass}>{content}</div>
                )}
              </motion.div>
            );
          })}
        </div>
      ))}
    </motion.div>
  );
}
