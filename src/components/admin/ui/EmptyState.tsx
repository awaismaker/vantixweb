import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * A beautiful "there is nothing here" — used for an empty inbox, an empty
 * notes list, an activity feed with no events yet. The point is that empty
 * is a normal, designed state, not a fallback nobody styled.
 */
export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
  compact = false,
}: {
  icon: LucideIcon;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
  compact?: boolean;
}) {
  return (
    <div className={cn('flex flex-col items-center text-center', compact ? 'px-6 py-10' : 'px-6 py-16', className)}>
      <span
        aria-hidden
        className="grid size-12 place-items-center rounded-2xl border border-line bg-[linear-gradient(160deg,rgba(255,255,255,0.05),rgba(255,255,255,0.015))] text-muted"
      >
        <Icon className="size-5" />
      </span>
      <p className="mt-4 text-[0.9375rem] font-medium text-bone">{title}</p>
      {description && <p className="mx-auto mt-1.5 max-w-sm text-[0.8125rem] leading-relaxed text-muted">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
