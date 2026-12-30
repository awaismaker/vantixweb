import type { VoiceCallSource, VoiceConversationStatus } from '@/generated/prisma/enums';
import type { VoiceCallState } from './state';

/**
 * Only the enum *values* are imported above, the same pattern src/lib/leads.ts
 * uses for LeadStatus/LeadKind: Prisma emits enums as plain JS objects with
 * no runtime dependency on the database, so re-using them here (rather than
 * hand-rolling a parallel string union) keeps one definition of "what is a
 * valid call source" instead of two that can drift.
 */
export type { VoiceCallSource, VoiceConversationStatus };

/** Where the widget can be opened from today. Kept in sync with the VoiceCallSource enum by hand - see its doc comment in schema.prisma. */
export const VOICE_CALL_SOURCES: VoiceCallSource[] = ['HOMEPAGE', 'START_PROJECT', 'DISCOVERY_CALL'];

export const VOICE_CALL_SOURCE_LABELS: Record<VoiceCallSource, string> = {
  HOMEPAGE: 'Homepage',
  START_PROJECT: 'Start Project',
  DISCOVERY_CALL: 'Discovery Call',
};

/**
 * The shape returned by the session service and the /api/voice/session
 * route - a plain, serialisable summary, not the Prisma row itself (which
 * carries `Date` objects a client component would need to re-hydrate, and
 * relations nothing here needs yet).
 */
export interface VoiceSessionSummary {
  id: string;
  visitorId: string | null;
  callSource: VoiceCallSource;
  status: VoiceConversationStatus;
  currentState: VoiceCallState;
  startedAt: string;
  endedAt: string | null;
  durationSeconds: number | null;
}

export interface CreateVoiceSessionInput {
  callSource: VoiceCallSource;
  visitorId?: string | null;
}
