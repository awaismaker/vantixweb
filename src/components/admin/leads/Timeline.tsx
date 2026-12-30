import {
  PlusCircle,
  ArrowRightLeft,
  StickyNote,
  Mail,
  MailWarning,
  ShieldAlert,
  Download,
  Trash2,
  UserPlus,
  UserMinus,
  Archive,
  RotateCcw,
  Eye,
  EyeOff,
  Upload,
  type LucideIcon,
} from 'lucide-react';
import { History } from 'lucide-react';
import type { LeadEventType } from '@/generated/prisma/enums';
import { EVENT_LABELS, STATUS_LABELS } from '@/lib/leads';
import type { LeadStatus } from '@/generated/prisma/enums';
import { EmptyState } from '@/components/admin/ui/EmptyState';

/** Shared with RecentActivity on the dashboard, so an event type never has two different icons in two places. */
export const EVENT_ICONS: Record<LeadEventType, LucideIcon> = {
  CREATED: PlusCircle,
  STATUS_CHANGED: ArrowRightLeft,
  NOTE_ADDED: StickyNote,
  EMAIL_SENT: Mail,
  EMAIL_FAILED: MailWarning,
  MARKED_SPAM: ShieldAlert,
  EXPORTED: Download,
  ERASED: Trash2,
  ASSIGNED: UserPlus,
  UNASSIGNED: UserMinus,
  ARCHIVED: Archive,
  RESTORED: RotateCcw,
  VIEWED: Eye,
  MARKED_READ: Eye,
  MARKED_UNREAD: EyeOff,
  DELETED: Trash2,
  IMPORTED: Upload,
};

export type TimelineEvent = {
  id: string;
  type: LeadEventType;
  meta: unknown;
  actorEmail: string | null;
  createdAt: string;
};

const dateFormatter = new Intl.DateTimeFormat('en-US', {
  dateStyle: 'medium',
  timeStyle: 'short',
});

function describeMeta(type: LeadEventType, meta: unknown): string | null {
  if (!meta || typeof meta !== 'object') return null;
  const m = meta as Record<string, unknown>;

  if (type === 'STATUS_CHANGED' && m.from && m.to) {
    const from = STATUS_LABELS[m.from as LeadStatus] ?? String(m.from);
    const to = STATUS_LABELS[m.to as LeadStatus] ?? String(m.to);
    return `${from} → ${to}`;
  }
  if (type === 'NOTE_ADDED' && typeof m.preview === 'string') {
    return `"${m.preview}${m.preview.length >= 140 ? '…' : ''}"`;
  }
  if ((type === 'ASSIGNED' || type === 'UNASSIGNED') && 'to' in m) {
    return type === 'ASSIGNED' ? 'Assigned to a team member' : 'Unassigned';
  }
  if (type === 'IMPORTED' && typeof m.row === 'number') {
    return `Row ${m.row} of an imported file`;
  }
  return null;
}

export function Timeline({ events }: { events: TimelineEvent[] }) {
  if (events.length === 0) {
    return <EmptyState icon={History} title="No activity recorded yet" compact />;
  }

  return (
    <ol className="relative space-y-0 px-2 py-2">
      {events.map((event, i) => {
        const Icon = EVENT_ICONS[event.type];
        const detail = describeMeta(event.type, event.meta);
        return (
          <li key={event.id} className="group relative flex gap-3.5 rounded-xl px-4 py-3 transition-colors hover:bg-white/[0.02]">
            <div className="relative flex flex-col items-center">
              <span className="grid size-7 shrink-0 place-items-center rounded-full border border-line bg-ink-2 text-muted transition-colors group-hover:border-accent/25 group-hover:text-accent">
                <Icon aria-hidden className="size-3.5" />
              </span>
              {i < events.length - 1 && <span aria-hidden className="w-px flex-1 bg-line" />}
            </div>
            <div className="min-w-0 flex-1 pb-1">
              <p className="text-[0.875rem] text-bone">{EVENT_LABELS[event.type]}</p>
              {detail && <p className="mt-0.5 truncate text-[0.8125rem] text-muted">{detail}</p>}
              <p className="mt-1 text-[0.75rem] text-muted-2">
                {dateFormatter.format(new Date(event.createdAt))}
                {event.actorEmail ? ` · ${event.actorEmail}` : ' · System'}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
