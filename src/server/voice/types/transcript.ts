import type { VoiceSpeaker } from '@/generated/prisma/enums';

export type { VoiceSpeaker };

/** Serialisable transcript line - see session.ts for why this isn't the raw Prisma row. */
export interface VoiceTranscriptEntry {
  id: string;
  sessionId: string;
  speaker: VoiceSpeaker;
  text: string;
  /** 0-1, or null until a real speech-to-text provider exists to produce one. */
  confidence: number | null;
  order: number;
  timestamp: string;
}

export interface AppendTranscriptInput {
  sessionId: string;
  speaker: VoiceSpeaker;
  text: string;
  confidence?: number | null;
}
