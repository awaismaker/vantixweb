'use client';

import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Archive, RotateCcw, Trash2, Eye, EyeOff } from 'lucide-react';
import {
  archiveLeadAction,
  deleteLeadAction,
  markReadAction,
  restoreDeletedLeadAction,
  restoreLeadAction,
} from '@/app/(admin)/admin/leads/actions';
import { Button } from '@/components/admin/ui/Button';

/**
 * Archive / restore / delete / read-state actions for the lead detail page.
 *
 * Destructive actions (delete, and archive — which changes the lead's
 * pipeline status) confirm via the browser's native `confirm()` rather than a
 * custom modal: the action is rare, the stakes are real but reversible (both
 * have a Restore counterpart), and a native dialog needs no extra component,
 * no focus-trap logic, and works identically with or without additional
 * client JS beyond what this component already requires.
 */
export function LeadActions({
  leadId,
  status,
  deletedAt,
  isRead,
  canArchive,
  canDelete,
}: {
  leadId: string;
  status: string;
  deletedAt: string | null;
  isRead: boolean;
  canArchive: boolean;
  canDelete: boolean;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const run = (action: () => Promise<{ ok: boolean; message?: string }>) => {
    startTransition(async () => {
      const result = await action();
      if (!result.ok) {
        alert(result.message ?? 'Something went wrong.');
      }
      router.refresh();
    });
  };

  if (deletedAt) {
    return (
      <Button
        variant="secondary"
        isLoading={isPending}
        onClick={() => run(() => restoreDeletedLeadAction(leadId))}
        leftIcon={<RotateCcw className="size-3.5" />}
      >
        Restore from trash
      </Button>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button
        variant="secondary"
        isLoading={isPending}
        onClick={() => run(() => markReadAction(leadId, !isRead))}
        leftIcon={isRead ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
      >
        {isRead ? 'Mark unread' : 'Mark read'}
      </Button>

      {canArchive && status !== 'ARCHIVED' && (
        <Button
          variant="secondary"
          isLoading={isPending}
          onClick={() => {
            if (window.confirm('Archive this lead? You can restore it at any time.')) {
              run(() => archiveLeadAction(leadId));
            }
          }}
          leftIcon={<Archive className="size-3.5" />}
        >
          Archive
        </Button>
      )}

      {canArchive && status === 'ARCHIVED' && (
        <Button variant="secondary" isLoading={isPending} onClick={() => run(() => restoreLeadAction(leadId))} leftIcon={<RotateCcw className="size-3.5" />}>
          Restore
        </Button>
      )}

      {canDelete && (
        <Button
          variant="danger"
          isLoading={isPending}
          onClick={() => {
            if (window.confirm('Delete this lead? It will be hidden from the inbox but can be restored from its page.')) {
              run(() => deleteLeadAction(leadId));
            }
          }}
          leftIcon={<Trash2 className="size-3.5" />}
        >
          Delete
        </Button>
      )}
    </div>
  );
}
