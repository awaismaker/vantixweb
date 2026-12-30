import 'server-only';
import type { Prisma } from '@/generated/prisma/client';
import { db } from '@/server/db/client';
import { logger } from '@/server/logger';

const log = logger.child('voice.analytics');

/**
 * Generic session events - state transitions, connection drops, provider
 * errors. Deliberately unopinionated about what `event` strings exist yet
 * (see the model's doc comment in schema.prisma): this sprint's callers are
 * the pipeline stub and the API routes recording lifecycle events like
 * `session.created` / `session.ended`, not anything AI-driven.
 */
export async function recordVoiceEvent(sessionId: string, event: string, meta: Record<string, unknown> = {}): Promise<void> {
  try {
    await db.voiceAnalytics.create({ data: { sessionId, event, meta: meta as Prisma.InputJsonValue } });
  } catch (error) {
    // Analytics must never be why a call fails - log and move on, the same
    // trade audit.service.ts's recordAudit makes for the same reason.
    log.warn('failed to record voice analytics event', {
      sessionId,
      event,
      detail: error instanceof Error ? error.message : String(error),
    });
  }
}

export async function listVoiceEvents(sessionId: string) {
  return db.voiceAnalytics.findMany({
    where: { sessionId },
    orderBy: { createdAt: 'asc' },
  });
}
