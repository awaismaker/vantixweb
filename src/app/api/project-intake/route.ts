import { NextResponse } from 'next/server';
import { submitLeadIntake } from '@/server/services/lead-intake.service';
import { getRequestMeta } from '@/server/http/request-meta';
import { isAppError, ValidationError } from '@/server/errors';
import { logger } from '@/server/logger';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/**
 * Real backend submission for the "Start a project" chat flow
 * (ChatOverlay -> ProjectReviewCard). Not the same endpoint as the legacy
 * /api/contact (which predates honeypot/origin checks and exists only for
 * callers that already link to it) — this is the current, active path for
 * the one new caller that needs it.
 *
 * Thin by design, same as every other caller of submitLeadIntake: rate
 * limiting, spam scoring, duplicate-submission detection, persistence and
 * email notification all live in that one funnel. This function's job is
 * only to check the request's origin, gather metadata, and translate the
 * result into a response the client can trust — it must never report success
 * before submitLeadIntake has actually persisted the lead.
 */

const log = logger.child('api.project-intake');

export async function POST(request: Request) {
  const meta = await getRequestMeta();
  if (!meta.originIsTrusted) {
    return NextResponse.json({ error: 'Request origin could not be verified.' }, { status: 403 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  }

  try {
    const { lead } = await submitLeadIntake(
      { ...body, kind: 'PROJECT_ENQUIRY' },
      {
        ip: meta.ip,
        userAgent: meta.userAgent,
        source: 'chat-widget',
        // The chat has no static form for a bot to fill instantly, so neither
        // spam signal applies here — the shared rate-limit/duplicate/message
        // scoring in submitLeadIntake still fully covers this path.
        honeypotFilled: false,
        elapsedMs: null,
      },
    );

    return NextResponse.json({ ok: true, leadId: lead.id });
  } catch (error) {
    if (isAppError(error)) {
      const publicError = error.toPublic();
      return NextResponse.json(
        { error: publicError.message, fieldErrors: error instanceof ValidationError ? error.fieldErrors : undefined },
        { status: error.status },
      );
    }

    log.error('unexpected failure submitting project intake', {
      detail: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json({ error: 'Something went wrong on our end. Please try again.' }, { status: 500 });
  }
}
