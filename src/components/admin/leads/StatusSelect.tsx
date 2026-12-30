'use client';

import { useState, useTransition } from 'react';
import { Loader2 } from 'lucide-react';
import type { LeadStatus } from '@/generated/prisma/enums';
import { STATUS_LABELS, STATUS_FLOW } from '@/lib/leads';
import { changeLeadStatusAction } from '@/app/(admin)/admin/leads/actions';
import { Select } from '@/components/admin/ui/Select';

/**
 * Status changes as a live dropdown rather than a form-submit-and-reload: the
 * lead detail page is otherwise read-heavy, and a full navigation for a
 * one-field update would be a worse experience than the instant feedback a
 * direct Server Action call gives here.
 *
 * The dropdown lists the normal next steps from `STATUS_FLOW` first, then
 * every other status below a divider — the common case is one click, and
 * nothing is ever actually blocked, since a correction should never require
 * an owner's help.
 */
export function StatusSelect({ leadId, status }: { leadId: string; status: LeadStatus }) {
  const [current, setCurrent] = useState(status);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const suggested = STATUS_FLOW[current] ?? [];
  const rest = (Object.keys(STATUS_LABELS) as LeadStatus[]).filter((s) => s !== current && !suggested.includes(s));

  const onChange = (next: LeadStatus) => {
    const previous = current;
    setCurrent(next);
    setError(null);
    startTransition(async () => {
      const result = await changeLeadStatusAction(leadId, next);
      if (!result.ok) {
        setCurrent(previous);
        setError(result.message);
      }
    });
  };

  return (
    <div>
      <div className="flex items-center gap-2">
        <Select
          value={current}
          disabled={isPending}
          onChange={(e) => onChange(e.target.value as LeadStatus)}
          wrapperClassName="flex-1"
          aria-label="Change status"
        >
          {suggested.length > 0 && (
            <optgroup label="Suggested next">
              {suggested.map((s) => (
                <option key={s} value={s}>
                  {STATUS_LABELS[s]}
                </option>
              ))}
            </optgroup>
          )}
          <option value={current}>{STATUS_LABELS[current]} (current)</option>
          <optgroup label="Other">
            {rest.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABELS[s]}
              </option>
            ))}
          </optgroup>
        </Select>
        {isPending && <Loader2 className="size-4 shrink-0 animate-spin text-muted" />}
      </div>
      {error && <p className="mt-1.5 text-[0.75rem] text-accent">{error}</p>}
    </div>
  );
}
