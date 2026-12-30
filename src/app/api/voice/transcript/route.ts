import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { appendTranscriptEntry, getTranscript } from '@/server/voice/transcript/transcript.service';
import { VOICE_CONFIG } from '@/server/voice/config/voice.config';
import { isAppError } from '@/server/errors';
import { logger } from '@/server/logger';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const log = logger.child('api.voice.transcript');

const appendSchema = z.object({
  sessionId: z.string().min(1),
  speaker: z.enum(['VISITOR', 'ASSISTANT']),
  text: z.string().trim().min(1).max(VOICE_CONFIG.MAX_TRANSCRIPT_TEXT_LENGTH),
  confidence: z.number().min(0).max(1).optional(),
});

/**
 * GET returns the transcript so far, in order. POST appends one line.
 *
 * There is no speech recognition behind this yet - a caller (today, only
 * the mock provider path, manual testing, or a future real provider) is
 * responsible for producing `text` itself. This route is pure storage.
 */
export async function GET(request: NextRequest) {
  const sessionId = request.nextUrl.searchParams.get('sessionId');
  if (!sessionId) return NextResponse.json({ error: 'sessionId is required.' }, { status: 422 });

  try {
    const transcript = await getTranscript(sessionId);
    return NextResponse.json({ transcript });
  } catch (error) {
    if (isAppError(error)) return NextResponse.json(error.toPublic(), { status: error.status });
    log.error('failed to fetch transcript', { sessionId, detail: error instanceof Error ? error.message : String(error) });
    return NextResponse.json({ error: 'Something went wrong.' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = appendSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid request.', fieldErrors: parsed.error.flatten().fieldErrors }, { status: 422 });
    }

    const entry = await appendTranscriptEntry({
      sessionId: parsed.data.sessionId,
      speaker: parsed.data.speaker,
      text: parsed.data.text,
      confidence: parsed.data.confidence,
    });
    return NextResponse.json({ entry }, { status: 201 });
  } catch (error) {
    if (isAppError(error)) return NextResponse.json(error.toPublic(), { status: error.status });
    log.error('failed to append transcript entry', { detail: error instanceof Error ? error.message : String(error) });
    return NextResponse.json({ error: 'Something went wrong.' }, { status: 500 });
  }
}
