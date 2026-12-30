'use client';

import { User, DollarSign, Clock } from 'lucide-react';
import { LeadQualityBadge, type LeadQuality } from './LeadReport';

type Lead = {
  id: string;
  status: string;
  durationSeconds: number | null;

  report: {
    name: string | null;
    email: string | null;
    budget: string | null;
    leadScore: number | null;
    leadQuality: LeadQuality | null;
  } | null;
};

interface LeadInboxProps {
  leads: Lead[];
  selectedId: string | null;
  onSelect(id: string): void;
}

export function LeadInbox({
  leads,
  selectedId,
  onSelect,
}: LeadInboxProps) {
  if (leads.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-white/10 p-8 text-center text-muted">
        No voice conversations yet.
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {leads.map((lead) => (
        <button
          key={lead.id}
          onClick={() => onSelect(lead.id)}
          className={`w-full rounded-xl border p-4 text-left transition ${
            selectedId === lead.id
              ? 'border-orange-500 bg-orange-500/10'
              : 'border-white/10 hover:border-orange-500/40 hover:bg-white/5'
          }`}
        >
          <div className="flex items-center gap-3">
            <User className="h-5 w-5 text-orange-400" />

            <div className="min-w-0 flex-1">
              <div className="truncate font-semibold">
                {lead.report?.name ?? 'Unknown Visitor'}
              </div>

              <div className="truncate text-xs text-muted">
                {lead.report?.email ?? 'No email'}
              </div>
            </div>

            {lead.report?.leadQuality && <LeadQualityBadge quality={lead.report.leadQuality} />}
          </div>

          <div className="mt-4 flex items-center justify-between text-xs text-muted">
            <span className="flex items-center gap-1">
              <DollarSign className="h-3.5 w-3.5" />
              {lead.report?.budget ?? '-'}
            </span>

            <span className="flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" />
              {lead.durationSeconds
                ? `${Math.floor(lead.durationSeconds / 60)}m`
                : '-'}
            </span>
          </div>
        </button>
      ))}
    </div>
  );
}