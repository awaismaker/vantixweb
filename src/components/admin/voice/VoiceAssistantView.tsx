import { Phone, FileText, Clock, DollarSign } from 'lucide-react';
import { requirePermission } from '@/server/auth/rbac';
import { Panel, PanelHeader } from '@/components/admin/Panel';
import { db } from '@/server/db/client';
import { VoiceCRM } from '@/components/voice/VoiceCRM';
import type { VoiceReport } from '@/components/voice/LeadReport';

type VoiceCallRow = {
  id: string;
  status: string;
  durationSeconds: number | null;
  report: VoiceReport | null;
  transcripts: { id: string; speaker: string; text: string; order: number }[];
};

function toCount(value: unknown): number {
  const count = Number(value);
  return Number.isFinite(count) ? count : 0;
}

function normaliseCalls(
  raw: unknown,
  reportsBySession: Map<string, VoiceReport>,
  transcriptsBySession: Map<string, Record<string, unknown>[]>,
): VoiceCallRow[] {
  if (!Array.isArray(raw)) return [];

  return raw
    .filter((call): call is Record<string, unknown> => Boolean(call) && typeof call === 'object')
    .map((call) => {
      const id = String(call.id ?? '');
      const transcripts = transcriptsBySession.get(id) ?? (Array.isArray(call.transcripts) ? call.transcripts : []);
      const report = reportsBySession.get(id) ?? (call.report && typeof call.report === 'object' ? call.report : null);
      return {
        id,
        status: typeof call.status === 'string' ? call.status : 'UNKNOWN',
        durationSeconds: typeof call.durationSeconds === 'number' ? call.durationSeconds : null,
        report: report as VoiceReport | null,
        transcripts: transcripts
          .filter(
            (message): message is Record<string, unknown> =>
              Boolean(message) && typeof message === 'object',
          )
          .map((message) => ({
            id: String(message.id ?? ''),
            speaker: String(message.speaker ?? 'ASSISTANT'),
            text: String(message.text ?? ''),
            order: Number.isFinite(Number(message.order)) ? Number(message.order) : 0,
          }))
          .sort((a, b) => a.order - b.order),
      };
    });
}

/**
 * Server-rendered body shared by `/admin/voice-assistant` (canonical) and
 * `/admin/voice` (legacy alias). Each route owns its own `page.tsx` metadata.
 */
export async function VoiceAssistantView({ returnTo = '/admin/voice-assistant' }: { returnTo?: string }) {
  await requirePermission('admin:access', returnTo);

  const [rawCalls, totalCallsRaw, completedCallsRaw, averageDuration, reportsGeneratedRaw] = await Promise.all([
    db.voiceSession.findMany({
      orderBy: {
        createdAt: 'desc',
      },
      take: 50,
    }),
    db.voiceSession.count(),
    db.voiceSession.count({
      where: {
        status: 'COMPLETED',
      },
    }),
    db.voiceSession.aggregate({
      _avg: {
        durationSeconds: true,
      },
    }),
    db.voiceReport.count(),
  ]);

  // Fetch the related reports and transcripts in two batched queries rather
  // than one query per session: the database sits across a network link, so
  // N+1 here turns a sub-second page into a minute-long one.
  const callRows = Array.isArray(rawCalls)
    ? rawCalls.filter((call: unknown): call is Record<string, unknown> => Boolean(call) && typeof call === 'object')
    : [];
  const sessionIds = callRows.map((call) => String(call.id ?? '')).filter(Boolean);

  const [rawReports, rawTranscripts] =
    sessionIds.length > 0
      ? await Promise.all([
          db.voiceReport.findMany({ where: { sessionId: { in: sessionIds } } }),
          db.voiceTranscript.findMany({
            where: { sessionId: { in: sessionIds } },
            orderBy: { order: 'asc' },
          }),
        ])
      : [[], []];

  const reportsBySession = new Map<string, VoiceReport>();
  for (const report of Array.isArray(rawReports) ? rawReports : []) {
    if (report && typeof report === 'object' && report.sessionId) {
      reportsBySession.set(String(report.sessionId), report as VoiceReport);
    }
  }

  const transcriptsBySession = new Map<string, Record<string, unknown>[]>();
  for (const message of Array.isArray(rawTranscripts) ? rawTranscripts : []) {
    if (!message || typeof message !== 'object' || !message.sessionId) continue;
    const key = String(message.sessionId);
    const list = transcriptsBySession.get(key) ?? [];
    list.push(message);
    transcriptsBySession.set(key, list);
  }

  const voiceCalls = normaliseCalls(callRows, reportsBySession, transcriptsBySession);
  const totalCalls = toCount(totalCallsRaw);
  const completedCalls = toCount(completedCallsRaw);
  const reportsGenerated = toCount(reportsGeneratedRaw);
  const conversionRate = totalCalls === 0 ? 0 : Math.round((completedCalls / totalCalls) * 100);
  const averageRaw = averageDuration?._avg?.durationSeconds;
  const averageSeconds = Number.isFinite(Number(averageRaw)) ? Math.round(Number(averageRaw)) : 0;
  const averageMinutes = Math.floor(averageSeconds / 60);
  const remainingSeconds = averageSeconds % 60;

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div>
        <h2 className="font-display text-[1.75rem] font-semibold tracking-[-0.035em] text-sheen">
          Voice Assistant
        </h2>
        <p className="mt-2 max-w-2xl text-[0.9375rem] leading-relaxed text-muted">
          Every client conversation, transcript and AI-qualified lead report from your website assistant.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Panel className="p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[0.6875rem] uppercase tracking-[0.14em] text-muted-2">Total Calls</p>
              <h3 className="mt-2 font-display text-[1.75rem] font-semibold text-sheen tnum">{totalCalls}</h3>
            </div>
            <span className="grid size-10 place-items-center rounded-xl border border-accent/20 bg-accent/[0.1]">
              <Phone aria-hidden className="size-5 text-accent" />
            </span>
          </div>
        </Panel>

        <Panel className="p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[0.6875rem] uppercase tracking-[0.14em] text-muted-2">Reports Generated</p>
              <h3 className="mt-2 font-display text-[1.75rem] font-semibold text-sheen tnum">{reportsGenerated}</h3>
            </div>
            <span className="grid size-10 place-items-center rounded-xl border border-emerald-400/20 bg-emerald-400/[0.08]">
              <FileText aria-hidden className="size-5 text-emerald-300" />
            </span>
          </div>
        </Panel>

        <Panel className="p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[0.6875rem] uppercase tracking-[0.14em] text-muted-2">Avg Call Time</p>
              <h3 className="mt-2 font-display text-[1.75rem] font-semibold text-sheen tnum">
                {averageMinutes}m {remainingSeconds}s
              </h3>
            </div>
            <span className="grid size-10 place-items-center rounded-xl border border-line-2 bg-white/[0.03]">
              <Clock aria-hidden className="size-5 text-bone/70" />
            </span>
          </div>
        </Panel>

        <Panel className="p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[0.6875rem] uppercase tracking-[0.14em] text-muted-2">Conversion Rate</p>
              <h3 className="mt-2 font-display text-[1.75rem] font-semibold text-sheen tnum">{conversionRate}%</h3>
            </div>
            <span className="grid size-10 place-items-center rounded-xl border border-accent/20 bg-accent/[0.1]">
              <DollarSign aria-hidden className="size-5 text-accent" />
            </span>
          </div>
        </Panel>
      </div>

      <Panel>
        <PanelHeader
          title="Voice Calls"
          description="Every conversation that came from your website, with its transcript and AI-generated report."
        />
        <div className="p-5 sm:p-6">
          <VoiceCRM calls={voiceCalls} />
        </div>
      </Panel>
    </div>
  );
}
