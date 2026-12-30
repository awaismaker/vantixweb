import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { generateVoiceReportForSession } from '@/server/voice/pipeline/pipeline';
import { isAppError } from '@/server/errors';
import { logger } from '@/server/logger';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const log = logger.child('api.voice.report.generate');

const schema = z.object({ sessionId: z.string().min(1) });

/**
 * Turns a finished call's transcript into the structured VoiceReport. The
 * widget calls this once, right after /api/voice/end, while showing its
 * "wrapping up" state - see extraction.service.ts for what actually runs.
 *
 * A failure here still returns 200-shaped data where possible (the
 * unmodified, still-empty report) rather than surfacing as a broken call:
 * generateVoiceReportForSession already swallows extraction failures and
 * returns the existing report, so this route only needs to handle the
 * genuinely exceptional case (bad sessionId, database down).
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid request.', fieldErrors: parsed.error.flatten().fieldErrors }, { status: 422 });
    }

    const report = await generateVoiceReportForSession(parsed.data.sessionId);
    return NextResponse.json({ report });
  } catch (error) {
    if (isAppError(error)) return NextResponse.json(error.toPublic(), { status: error.status });
    log.error('failed to generate voice report', { detail: error instanceof Error ? error.message : String(error) });
    return NextResponse.json({ error: 'Something went wrong summarizing the call.' }, { status: 500 });
  }
}
