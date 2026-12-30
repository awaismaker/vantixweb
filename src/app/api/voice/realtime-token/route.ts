import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { createRealtimeSession } from '@/server/voice/realtime/realtime-session.service';
import { VOICE_CALL_SOURCES, type VoiceCallSource } from '@/server/voice/types/session';
import { isAppError } from '@/server/errors';
import { logger } from '@/server/logger';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const log = logger.child('api.voice.realtime-token');

const schema = z.object({
  callSource: z.enum(VOICE_CALL_SOURCES as [VoiceCallSource, ...VoiceCallSource[]]),
});

/**
 * Mints one ephemeral OpenAI Realtime client secret per call. This is the
 * ONLY place `OPENAI_API_KEY` is read (inside createRealtimeSession, itself
 * only reachable from here and from nothing that runs in a browser) - the
 * response body contains nothing but a short-lived token and an expiry.
 *
 * OpenAIRealtimeProvider calls this once, immediately before opening the
 * WebRTC connection; the returned secret is single-use and expires in
 * roughly a minute, so there is nothing worth caching here.
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid request.', fieldErrors: parsed.error.flatten().fieldErrors }, { status: 422 });
    }

    const credentials = await createRealtimeSession(parsed.data.callSource);
    return NextResponse.json(credentials);
  } catch (error) {
    if (isAppError(error)) return NextResponse.json(error.toPublic(), { status: error.status });
    log.error('failed to mint realtime token', { detail: error instanceof Error ? error.message : String(error) });
    return NextResponse.json({ error: 'The voice assistant is temporarily unavailable.' }, { status: 500 });
  }
}
