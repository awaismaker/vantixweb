import 'server-only';
import { createVoiceSession, endVoiceSession } from '../session/session.service';
import { recordVoiceEvent } from '../analytics/analytics.service';
import { generateVoiceReport } from '../report/extraction.service';
import type { CreateVoiceSessionInput, VoiceSessionSummary } from '../types/session';
import type { VoiceReportRecord } from '../types/report';

/**
 * The conversation pipeline - the one place that composes the voice
 * services into a lifecycle, so /api/voice/* routes call one function each
 * rather than re-assembling "create a session, then log that it happened"
 * inline in every handler.
 *
 * This is deliberately thin today. The full pipeline Sprint 5.2/5.3 build
 * toward looks like:
 *
 *   audio in → [speech-to-text] → transcript.appendTranscriptEntry
 *                                        ↓
 *                              [LLM turn, using VoiceProvider]
 *                                        ↓
 *   audio out ← [text-to-speech] ← transcript.appendTranscriptEntry
 *                                        ↓
 *                        [report extraction] → report.updateReport
 *
 * Every arrow above is a real seam already defined in this sprint (a
 * service function, or the VoiceProvider interface) - Sprint 5.2 fills in
 * the bracketed steps, it does not invent new ones.
 */

export async function startVoiceConversation(input: CreateVoiceSessionInput): Promise<VoiceSessionSummary> {
  const session = await createVoiceSession(input);
  await recordVoiceEvent(session.id, 'session.created', { callSource: session.callSource });
  return session;
}

export async function endVoiceConversation(
  sessionId: string,
  status: 'COMPLETED' | 'ABANDONED' | 'ERROR' = 'COMPLETED',
): Promise<VoiceSessionSummary> {
  const session = await endVoiceSession(sessionId, status);
  await recordVoiceEvent(sessionId, 'session.ended', { status, durationSeconds: session.durationSeconds });
  return session;
}

/**
 * The extraction step the doc comment above marks as the pipeline's final
 * arrow. Called once, by the widget, right after `endVoiceConversation` -
 * kept as a separate step rather than folded into it because extraction is
 * an LLM call (seconds, can fail) while ending a session is a database
 * write that must always succeed quickly; conflating them would mean a slow
 * or failing extraction blocks the visitor's call from ending cleanly.
 */
export async function generateVoiceReportForSession(sessionId: string): Promise<VoiceReportRecord> {
  const report = await generateVoiceReport(sessionId);
  await recordVoiceEvent(sessionId, 'report.generated', { leadScore: report.leadScore, leadQuality: report.leadQuality });
  return report;
}
