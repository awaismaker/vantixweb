import type { LeadKind, LeadStatus } from '@/generated/prisma/enums';
import { STATUS_LABELS, STATUS_STYLES, KIND_LABELS, derivePriority, PRIORITY_LABELS, PRIORITY_STYLES } from '@/lib/leads';
import { cn } from '@/lib/utils';

const pillBase =
  'inline-flex h-6 items-center gap-1.5 rounded-full border px-2.5 text-[0.6875rem] font-medium leading-none whitespace-nowrap tracking-[-0.01em]';

export function StatusBadge({ status, className }: { status: LeadStatus; className?: string }) {
  return (
    <span className={cn(pillBase, STATUS_STYLES[status], className)}>
      <span aria-hidden className="size-1.5 rounded-full bg-current" />
      {STATUS_LABELS[status]}
    </span>
  );
}

export function KindBadge({ kind, className }: { kind: LeadKind; className?: string }) {
  return (
    <span className={cn(pillBase, 'border-line-2 bg-white/[0.03] text-muted', className)}>
      {KIND_LABELS[kind]}
    </span>
  );
}

/** See src/lib/leads.ts `derivePriority` — this is advisory, not a stored field. */
export function PriorityBadge({
  lead,
  className,
}: {
  lead: { kind: LeadKind; budget?: string | null; spamScore: number; status: LeadStatus };
  className?: string;
}) {
  const priority = derivePriority(lead);
  return <span className={cn(pillBase, PRIORITY_STYLES[priority], className)}>{PRIORITY_LABELS[priority]}</span>;
}

export function UnreadDot({ show }: { show: boolean }) {
  if (!show) return <span className="inline-block size-2 shrink-0" aria-hidden />;
  return (
    <span
      aria-label="Unread"
      title="Unread"
      className="inline-block size-2 shrink-0 rounded-full bg-accent shadow-[0_0_0_3px_rgba(254,119,67,0.16)]"
    />
  );
}
