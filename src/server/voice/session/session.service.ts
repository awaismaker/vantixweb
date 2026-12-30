import 'server-only';
import { db } from '@/server/db/client';
import { logger } from '@/server/logger';
import { NotFoundError } from '@/server/errors';
import { isVoiceCallState, type VoiceCallState } from '../types/state';
import type { CreateVoiceSessionInput, VoiceSessionSummary } from '../types/session';
import { EMPTY_VOICE_REPORT } from '../types/report';
import { toWriteData } from '../report/report.service';

/**
 * The only module that touches the VoiceSession table, mirroring the rule
 * src/server/README.md states for the rest of the app: business logic
 * lives in services, nothing else talks to Prisma. The /api/voice/* routes
 * are transport - they parse a request, call one of these, and shape a
 * response.
 */

const log = logger.child('voice.session');

function toSummary(row: {
  id: string;
  visitorId: string | null;
  callSource: VoiceSessionSummary['callSource'];
  status: VoiceSessionSummary['status'];
  currentState: string;
  startedAt: Date;
  endedAt: Date | null;
  durationSeconds: number | null;
}): VoiceSessionSummary {
  return {
    id: row.id,
    visitorId: row.visitorId,
    callSource: row.callSource,
    status: row.status,
    // Defensive fallback to 'idle' rather than throwing: a row written by a
    // future, wider set of UI states than this version of the app knows
    // about should still be readable, not a 500.
    currentState: isVoiceCallState(row.currentState) ? row.currentState : 'idle',
    startedAt: row.startedAt.toISOString(),
    endedAt: row.endedAt?.toISOString() ?? null,
    durationSeconds: row.durationSeconds,
  };
}

/**
 * Creates the session and its (empty) report in one write, the same nested-
 * create pattern lead.service.ts uses for a Lead and its Booking - a
 * session with no report row would just mean every future report read
 * needs to handle "not found yet" as a real case rather than a bug, and
 * there is no benefit to that laxness here.
 */
export async function createVoiceSession(input: CreateVoiceSessionInput): Promise<VoiceSessionSummary> {
  const session = await db.voiceSession.create({
    data: {
      callSource: input.callSource,
      visitorId: input.visitorId ?? null,
      report: { create: toWriteData(EMPTY_VOICE_REPORT) },
    },
  });

  log.info('voice session created', { sessionId: session.id, callSource: session.callSource });
  return toSummary(session);
}

export async function getVoiceSession(sessionId: string): Promise<VoiceSessionSummary> {
  const session = await db.voiceSession.findUnique({ where: { id: sessionId } });
  if (!session) throw new NotFoundError('VoiceSession', sessionId);
  return toSummary(session);
}

/** Advance the session's UI state. Purely a record of what the client observed - this never drives anything, since the state machine itself only ever runs in the browser. */
export async function updateVoiceSessionState(sessionId: string, state: VoiceCallState): Promise<VoiceSessionSummary> {
  const session = await db.voiceSession.update({
    where: { id: sessionId },
    data: { currentState: state },
  });
  return toSummary(session);
}

export async function endVoiceSession(
  sessionId: string,
  status: 'COMPLETED' | 'ABANDONED' | 'ERROR' = 'COMPLETED',
): Promise<VoiceSessionSummary> {
  const existing = await db.voiceSession.findUnique({ where: { id: sessionId }, select: { startedAt: true } });
  if (!existing) throw new NotFoundError('VoiceSession', sessionId);

  const endedAt = new Date();
  const durationSeconds = Math.max(0, Math.round((endedAt.getTime() - existing.startedAt.getTime()) / 1000));

  const session = await db.voiceSession.update({
    where: { id: sessionId },
    data: { status, currentState: 'disconnected', endedAt, durationSeconds },
  });

  log.info('voice session ended', { sessionId, status, durationSeconds });
  return toSummary(session);
}
