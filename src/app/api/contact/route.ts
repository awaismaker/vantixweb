import { NextResponse } from 'next/server';
import { submitLeadIntake } from '@/server/services/lead-intake.service';
import { getRequestMeta } from '@/server/http/request-meta';
import { isAppError, ValidationError } from '@/server/errors';
import { logger } from '@/server/logger';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/**
 * Legacy compatibility endpoint.
 *
 * Sprint 1–2 documented this as "the form endpoint"; Sprint 3 moved both
 * public forms to Server Actions (see (marketing)/contact/actions.ts and
 * (marketing)/book/actions.ts), which get Next's built-in same-origin
 * enforcement for free and need no client-side fetch/JSON layer. This route
 * stays only so nothing that already links to `/api/contact` (documentation,
 * an external integration, a bookmarked request) breaks — and it is now a
 * thin adapter over the same `submitLeadIntake` the actions call, not an
 * independent, drifted implementation. There is exactly one place the
 * business logic — spam scoring, rate limiting, email dispatch — lives.
 */

const log = logger.child('contact-route');

export async function POST(request: Request) {
  let body: Record<string, unknown>;

  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  }

  // This endpoint predates the honeypot/timing fields the forms now send;
  // callers that never adopt them simply skip those two spam signals rather
  // than being rejected for omitting fields they never knew about.
  const meta = await getRequestMeta();
  const kind = body.kind === 'discovery-call' || body.kind === 'DISCOVERY_CALL' ? 'DISCOVERY_CALL' : 'PROJECT_ENQUIRY';

  try {
    await submitLeadIntake(
      { ...body, kind },
      {
        ip: meta.ip,
        userAgent: meta.userAgent,
        source: 'api-contact-legacy',
        honeypotFilled: Boolean(body.hp_token),
        elapsedMs: null,
      },
    );

    return NextResponse.json({ ok: true });
  } catch (error) {
    if (isAppError(error)) {
      const publicError = error.toPublic();
      return NextResponse.json(
        { error: publicError.message, fieldErrors: error instanceof ValidationError ? error.fieldErrors : undefined },
        { status: error.status },
      );
    }

    log.error('unexpected failure on legacy contact endpoint', {
      detail: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json({ error: 'Something went wrong on our end. Please try again.' }, { status: 500 });
  }
}
