'use client';

import { useMemo, useState } from 'react';
import { LeadInbox } from './LeadInbox';
import { TranscriptViewer } from './TranscriptViewer';
import { LeadReport, type VoiceReport } from './LeadReport';

type VoiceCall = {
  id: string;
  status: string;
  durationSeconds: number | null;

  report: VoiceReport | null;

  transcripts: {
    id: string;
    speaker: string;
    text: string;
    order: number;
  }[];
};

interface VoiceCRMProps {
  calls: VoiceCall[];
}

export function VoiceCRM({ calls }: VoiceCRMProps) {
  const [selectedId, setSelectedId] = useState(
    calls[0]?.id ?? null
  );

  const selectedCall = useMemo(
    () => calls.find((c) => c.id === selectedId) ?? calls[0],
    [calls, selectedId]
  );

  return (
    <div className="grid gap-6 lg:grid-cols-[340px_1fr]">

      <LeadInbox
        leads={calls}
        selectedId={selectedId}
        onSelect={setSelectedId}
      />

      <div className="space-y-6">

        <TranscriptViewer
    messages={selectedCall?.transcripts ?? []}
/>

        <LeadReport
          report={selectedCall?.report ?? null}
        />

      </div>

    </div>
  );
}