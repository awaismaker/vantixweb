import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { endVoiceConversation } from '@/server/voice/pipeline/pipeline';
import { isAppError } from '@/server/errors';
import { logger } from '@/server/logger';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const log = logger.child('api.voice.end');

const schema = z.object({
  sessionId: z.string().min(1),
  status: z.enum(['COMPLETED', 'ABANDONED', 'ERROR']).default('COMPLETED'),
});

/** Ends a session: stamps `endedAt`/`durationSeconds` and records the closing analytics event. See pipeline.ts. */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid request.', fieldErrors: parsed.error.flatten().fieldErrors }, { status: 422 });
    }

    const session = await endVoiceConversation(parsed.data.sessionId, parsed.data.status);
    return NextResponse.json({ session });
  } catch (error) {
    if (isAppError(error)) return NextResponse.json(error.toPublic(), { status: error.status });
    log.error('failed to end voice session', { detail: error instanceof Error ? error.message : String(error) });
    return NextResponse.json({ error: 'Something went wrong ending the call.' }, { status: 500 });
  }
}
