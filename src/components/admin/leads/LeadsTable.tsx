'use client';

import { useMemo, useState, useTransition } from 'react';
import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import { Archive, Inbox, Mail, Trash2 } from 'lucide-react';
import type { LeadKind, LeadStatus } from '@/generated/prisma/enums';
import { StatusBadge, PriorityBadge, UnreadDot } from './Badges';
import { STATUS_LABELS } from '@/lib/leads';
import { bulkArchiveAction, bulkChangeStatusAction, bulkDeleteAction } from '@/app/(admin)/admin/leads/actions';
import { Button, LinkButton } from '@/components/admin/ui/Button';
import { Select } from '@/components/admin/ui/Select';
import { EmptyState } from '@/components/admin/ui/EmptyState';
import { cn } from '@/lib/utils';

export type LeadRow = {
  id: string;
  kind: LeadKind;
  status: LeadStatus;
  name: string;
  email: string;
  company: string | null;
  budget: string | null;
  spamScore: number;
  isRead: boolean;
  createdAt: string; // serialised for the client boundary
  payload: unknown;
  assignedTo: { id: string; name: string | null; email: string } | null;
  booking: { preferredDate: string; preferredWindow: string } | null;
};

const dateFormatter = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

function projectTypeOf(row: LeadRow): string {
  const payload = (row.payload ?? {}) as { projectType?: string; services?: string[] };
  if (payload.projectType) return payload.projectType;
  if (payload.services?.length) return payload.services.join(', ');
  return '—';
}

export function LeadsTable({
  leads,
  canBulkStatus,
  canArchive,
  canDelete,
  canExport,
}: {
  leads: LeadRow[];
  canBulkStatus: boolean;
  canArchive: boolean;
  canDelete: boolean;
  canExport: boolean;
}) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [isPending, startTransition] = useTransition();
  const [bulkMessage, setBulkMessage] = useState<string | null>(null);
  const prefersReducedMotion = useReducedMotion();

  const allSelected = leads.length > 0 && selected.size === leads.length;

  const toggleAll = () => setSelected(allSelected ? new Set() : new Set(leads.map((l) => l.id)));
  const toggleOne = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const selectedIds = useMemo(() => [...selected], [selected]);

  function runBulk(promise: Promise<{ ok: boolean; succeeded?: number; failed?: number; message?: string }>) {
    startTransition(async () => {
      const result = await promise;
      if (result.ok) {
        setBulkMessage(`Updated ${result.succeeded}${result.failed ? `, ${result.failed} failed` : ''}.`);
        setSelected(new Set());
      } else {
        setBulkMessage(result.message ?? 'Something went wrong.');
      }
      setTimeout(() => setBulkMessage(null), 4000);
    });
  }

  if (leads.length === 0) {
    return (
      <div className="rounded-2xl border border-line bg-white/[0.015]">
        <EmptyState
          icon={Inbox}
          title="No leads match these filters"
          description="Try widening a filter, or clear them all to see the full pipeline."
          action={
            <Link
              href="/admin/leads"
              className="text-[0.8125rem] text-accent underline decoration-line-2 underline-offset-4 hover:decoration-accent"
            >
              Clear filters
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <motion.div
      initial={prefersReducedMotion ? undefined : { opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
      className="overflow-hidden rounded-2xl border border-line"
    >
      {selected.size > 0 && (
        <div className="flex flex-wrap items-center gap-3 border-b border-line bg-accent/[0.06] px-4 py-2.5">
          <span className="text-[0.8125rem] font-medium text-bone">{selected.size} selected</span>
          <div className="ml-auto flex flex-wrap items-center gap-2">
            {canBulkStatus && (
              <Select
                uiSize="xs"
                disabled={isPending}
                defaultValue=""
                onChange={(e) => {
                  if (!e.target.value) return;
                  runBulk(bulkChangeStatusAction(selectedIds, e.target.value as LeadStatus));
                  e.target.value = '';
                }}
                aria-label="Set status for selected leads"
              >
                <option value="" disabled>
                  Set status…
                </option>
                {Object.entries(STATUS_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </Select>
            )}
            {canArchive && (
              <Button variant="secondary" size="xs" isLoading={isPending} onClick={() => runBulk(bulkArchiveAction(selectedIds))} leftIcon={<Archive className="size-3.5" />}>
                Archive
              </Button>
            )}
            {canExport && (
              <LinkButton variant="secondary" size="xs" href={`/admin/leads/export?ids=${selectedIds.join(',')}&format=csv`}>
                Export selected
              </LinkButton>
            )}
            {canDelete && (
              <Button
                variant="danger"
                size="xs"
                isLoading={isPending}
                onClick={() => {
                  if (window.confirm(`Delete ${selected.size} lead(s)? This can be undone from each lead's page.`)) {
                    runBulk(bulkDeleteAction(selectedIds));
                  }
                }}
                leftIcon={<Trash2 className="size-3.5" />}
              >
                Delete
              </Button>
            )}
          </div>
        </div>
      )}

      {bulkMessage && (
        <div role="status" className="border-b border-line bg-white/[0.02] px-4 py-2 text-[0.8125rem] text-muted">
          {bulkMessage}
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full min-w-[64rem] border-collapse text-left text-[0.8125rem]">
          <thead>
            <tr className="sticky top-16 z-10 border-b border-line bg-ink-2/95 text-[0.6875rem] uppercase tracking-[0.08em] text-muted-2 backdrop-blur-sm">
              <th className="w-10 px-4 py-3">
                <input type="checkbox" checked={allSelected} onChange={toggleAll} aria-label="Select all" />
              </th>
              <th className="px-3 py-3 font-medium">Lead</th>
              <th className="px-3 py-3 font-medium">Status</th>
              <th className="px-3 py-3 font-medium">Priority</th>
              <th className="px-3 py-3 font-medium">Project</th>
              <th className="px-3 py-3 font-medium">Budget</th>
              <th className="px-3 py-3 font-medium">Assigned</th>
              <th className="px-3 py-3 font-medium">Created</th>
            </tr>
          </thead>
          <tbody>
            {leads.map((lead) => (
              <tr
                key={lead.id}
                className={cn(
                  'border-b border-line/60 transition-colors duration-150 last:border-0 hover:bg-white/[0.03]',
                  !lead.isRead && 'bg-accent/[0.025]',
                )}
              >
                <td className="px-4 py-3">
                  <input
                    type="checkbox"
                    checked={selected.has(lead.id)}
                    onChange={() => toggleOne(lead.id)}
                    aria-label={`Select ${lead.name}`}
                  />
                </td>
                <td className="px-3 py-3">
                  <Link href={`/admin/leads/${lead.id}`} className="group flex items-center gap-2.5">
                    <UnreadDot show={!lead.isRead} />
                    <span className="min-w-0">
                      <span className="flex items-center gap-1.5">
                        <span className={cn('truncate font-medium text-bone group-hover:text-accent', !lead.isRead && 'font-semibold')}>
                          {lead.name}
                        </span>
                        {lead.kind === 'DISCOVERY_CALL' && (
                          <Mail aria-hidden className="size-3 shrink-0 text-muted-2" />
                        )}
                      </span>
                      <span className="block truncate text-[0.75rem] text-muted">
                        {lead.email}
                        {lead.company ? ` · ${lead.company}` : ''}
                      </span>
                    </span>
                  </Link>
                </td>
                <td className="px-3 py-3">
                  <StatusBadge status={lead.status} />
                </td>
                <td className="px-3 py-3">
                  <PriorityBadge lead={lead} />
                </td>
                <td className="max-w-[12rem] truncate px-3 py-3 text-muted">{projectTypeOf(lead)}</td>
                <td className="px-3 py-3 text-muted">{lead.budget ?? '—'}</td>
                <td className="px-3 py-3 text-muted">{lead.assignedTo ? (lead.assignedTo.name ?? lead.assignedTo.email) : 'Unassigned'}</td>
                <td className="whitespace-nowrap px-3 py-3 text-muted-2 tnum">{dateFormatter.format(new Date(lead.createdAt))}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </motion.div>
  );
}
