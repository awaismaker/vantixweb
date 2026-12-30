import 'server-only';
import { db } from '@/server/db/client';
import { ValidationError } from '@/server/errors';
import { VOICE_CONFIG } from '../config/voice.config';
import type { AppendTranscriptInput, VoiceTranscriptEntry } from '../types/transcript';

function toEntry(row: {
  id: string;
  sessionId: string;
  speaker: VoiceTranscriptEntry['speaker'];
  text: string;
  confidence: number | null;
  order: number;
  timestamp: Date;
}): VoiceTranscriptEntry {
  return {
    id: row.id,
    sessionId: row.sessionId,
    speaker: row.speaker,
    text: row.text,
    confidence: row.confidence,
    order: row.order,
    timestamp: row.timestamp.toISOString(),
  };
}

/**
 * Append one transcript line.
 *
 * `order` is computed here rather than trusted from the caller - the whole
 * point of an explicit order column (see its doc comment in schema.prisma)
 * is that it cannot be spoofed into landing lines out of sequence.
 */
export async function appendTranscriptEntry(input: AppendTranscriptInput): Promise<VoiceTranscriptEntry> {
  const text = input.text.trim();
  if (!text) throw new ValidationError('Transcript text must not be empty.', { text: ['Required.'] });
  if (text.length > VOICE_CONFIG.MAX_TRANSCRIPT_TEXT_LENGTH) {
    throw new ValidationError('Transcript text is too long.', {
      text: [`Must be ${VOICE_CONFIG.MAX_TRANSCRIPT_TEXT_LENGTH} characters or fewer.`],
    });
  }

  const last = await db.voiceTranscript.findFirst({
    where: { sessionId: input.sessionId },
    orderBy: { order: 'desc' },
    select: { order: true },
  });

  const row = await db.voiceTranscript.create({
    data: {
      sessionId: input.sessionId,
      speaker: input.speaker,
      text,
      confidence: input.confidence ?? null,
      order: (last?.order ?? -1) + 1,
    },
  });

  return toEntry(row);
}

export async function getTranscript(sessionId: string): Promise<VoiceTranscriptEntry[]> {
  const rows = await db.voiceTranscript.findMany({
    where: { sessionId },
    orderBy: { order: 'asc' },
  });
  return rows.map(toEntry);
}
