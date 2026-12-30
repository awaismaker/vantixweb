'use client';

import { useState, useTransition } from 'react';
import { Loader2 } from 'lucide-react';
import { assignLeadAction } from '@/app/(admin)/admin/leads/actions';
import { Select } from '@/components/admin/ui/Select';

export type AssignableUser = { id: string; name: string | null; email: string; role: string };

export function AssignSelect({
  leadId,
  assignedToId,
  users,
}: {
  leadId: string;
  assignedToId: string | null;
  users: AssignableUser[];
}) {
  const [current, setCurrent] = useState(assignedToId ?? '');
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const onChange = (nextId: string) => {
    const previous = current;
    setCurrent(nextId);
    setError(null);
    startTransition(async () => {
      const result = await assignLeadAction(leadId, nextId || null);
      if (!result.ok) {
        setCurrent(previous);
        setError(result.message);
      }
    });
  };

  return (
    <div>
      <div className="flex items-center gap-2">
        <Select value={current} disabled={isPending} onChange={(e) => onChange(e.target.value)} wrapperClassName="flex-1" aria-label="Assign to">
          <option value="">Unassigned</option>
          {users.map((user) => (
            <option key={user.id} value={user.id}>
              {user.name ?? user.email}
            </option>
          ))}
        </Select>
        {isPending && <Loader2 className="size-4 shrink-0 animate-spin text-muted" />}
      </div>
      {error && <p className="mt-1.5 text-[0.75rem] text-accent">{error}</p>}
    </div>
  );
}
