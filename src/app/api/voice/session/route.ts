import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { startVoiceConversation } from '@/server/voice/pipeline/pipeline';
import { getVoiceSession, updateVoiceSessionState } from '@/server/voice/session/session.service';
import { VOICE_CALL_SOURCES, type VoiceCallSource } from '@/server/voice/types/session';
import { VOICE_CALL_STATES } from '@/server/voice/types/state';
import { isAppError } from '@/server/errors';
import { logger } from '@/server/logger';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/**
 * POST creates a session (the widget's very first network call, the moment
 * someone opens it). PATCH records a UI state transition. GET re-fetches a
 * session, e.g. after a page reload while a call is notionally still open.
 *
 * No AI runs on this route - `startVoiceConversation` creates the DB rows
 * and logs an analytics event, nothing else. See pipeline.ts.
 */

const log = logger.child('api.voice.session');

const createSchema = z.object({
  callSource: z.enum(VOICE_CALL_SOURCES as [VoiceCallSource, ...VoiceCallSource[]]),
  visitorId: z.string().max(128).optional(),
});

const patchSchema = z.object({
  sessionId: z.string().min(1),
  state: z.enum(VOICE_CALL_STATES),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = createSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid request.', fieldErrors: parsed.error.flatten().fieldErrors }, { status: 422 });
    }

    const session = await startVoiceConversation(parsed.data);
    return NextResponse.json({ session }, { status: 201 });
  } catch (error) {
    if (isAppError(error)) return NextResponse.json(error.toPublic(), { status: error.status });
    log.error('failed to create voice session', { detail: error instanceof Error ? error.message : String(error) });
    return NextResponse.json({ error: 'Something went wrong starting the call.' }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  const sessionId = request.nextUrl.searchParams.get('sessionId');
  if (!sessionId) return NextResponse.json({ error: 'sessionId is required.' }, { status: 422 });

  try {
    const session = await getVoiceSession(sessionId);
    return NextResponse.json({ session });
  } catch (error) {
    if (isAppError(error)) return NextResponse.json(error.toPublic(), { status: error.status });
    log.error('failed to fetch voice session', { sessionId, detail: error instanceof Error ? error.message : String(error) });
    return NextResponse.json({ error: 'Something went wrong.' }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid request.', fieldErrors: parsed.error.flatten().fieldErrors }, { status: 422 });
    }

    const session = await updateVoiceSessionState(parsed.data.sessionId, parsed.data.state);
    return NextResponse.json({ session });
  } catch (error) {
    if (isAppError(error)) return NextResponse.json(error.toPublic(), { status: error.status });
    log.error('failed to update voice session state', { detail: error instanceof Error ? error.message : String(error) });
    return NextResponse.json({ error: 'Something went wrong.' }, { status: 500 });
  }
}
