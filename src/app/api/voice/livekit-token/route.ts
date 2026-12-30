import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { createLiveKitVoiceSession } from '@/server/voice/livekit/livekit-session.service';
import { VOICE_CALL_SOURCES, type VoiceCallSource } from '@/server/voice/types/session';
import { isAppError } from '@/server/errors';
import { logger } from '@/server/logger';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const log = logger.child('api.voice.livekit-token');

const schema = z.object({
  sessionId: z.string().min(1),
  callSource: z.enum(VOICE_CALL_SOURCES as [VoiceCallSource, ...VoiceCallSource[]]),
});

/**
 * Mints a LiveKit room token and dispatches the Gemini agent for one call.
 * The response contains only what the browser needs to open a LiveKit
 * connection - a room URL, a token, and the room's name. LIVEKIT_API_SECRET
 * and GOOGLE_API_KEY never leave the server; see livekit-session.service.ts.
 *
 * LiveKitGeminiProvider calls this once, immediately before connecting to
 * the room - the LiveKit-path equivalent of /api/voice/realtime-token.
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid request.', fieldErrors: parsed.error.flatten().fieldErrors }, { status: 422 });
    }

    const credentials = await createLiveKitVoiceSession(parsed.data.sessionId, parsed.data.callSource);
    return NextResponse.json(credentials);
  } catch (error) {
    if (isAppError(error)) return NextResponse.json(error.toPublic(), { status: error.status });
    log.error('failed to mint livekit token', { detail: error instanceof Error ? error.message : String(error) });
    return NextResponse.json({ error: 'The voice assistant is temporarily unavailable.' }, { status: 500 });
  }
}
