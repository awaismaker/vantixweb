import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { getReport, updateReport } from '@/server/voice/report/report.service';
import { isAppError } from '@/server/errors';
import { logger } from '@/server/logger';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const log = logger.child('api.voice.report');

/**
 * GET returns the report (every field null until Sprint 5.2's AI extraction
 * fills them in). PATCH accepts a partial update to any subset of fields -
 * every field is optional and independently nullable, matching
 * VoiceReportPatch exactly, so this route does not need to know the field
 * list itself; it just forwards whatever subset the caller sends.
 */

const stringArrayOrNull = z.array(z.string()).nullable().optional();
const stringOrNull = z.string().nullable().optional();

const patchSchema = z.object({
  sessionId: z.string().min(1),
  name: stringOrNull,
  email: stringOrNull,
  phone: stringOrNull,
  company: stringOrNull,
  budget: stringOrNull,
  timeline: stringOrNull,
  country: stringOrNull,
  state: stringOrNull,
  city: stringOrNull,
  business: stringOrNull,
  projectType: stringOrNull,
  currentWebsite: stringOrNull,
  requiredPages: stringArrayOrNull,
  features: stringArrayOrNull,
  integrations: stringArrayOrNull,
  branding: stringOrNull,
  deadline: stringOrNull,
  urgency: stringOrNull,
  painPoints: stringArrayOrNull,
  goals: stringArrayOrNull,
  traffic: stringOrNull,
  marketing: stringOrNull,
  seo: stringOrNull,
  hosting: stringOrNull,
  maintenance: stringOrNull,
  notes: stringOrNull,
  summary: stringOrNull,
  leadScore: z.number().int().min(0).max(100).nullable().optional(),
  leadQuality: z.enum(['COLD', 'WARM', 'HOT', 'VERY_HOT']).nullable().optional(),
  priority: stringOrNull,
  nextAction: stringOrNull,
});

export async function GET(request: NextRequest) {
  const sessionId = request.nextUrl.searchParams.get('sessionId');
  if (!sessionId) return NextResponse.json({ error: 'sessionId is required.' }, { status: 422 });

  try {
    const report = await getReport(sessionId);
    return NextResponse.json({ report });
  } catch (error) {
    if (isAppError(error)) return NextResponse.json(error.toPublic(), { status: error.status });
    log.error('failed to fetch voice report', { sessionId, detail: error instanceof Error ? error.message : String(error) });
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

    const { sessionId, ...patch } = parsed.data;
    const report = await updateReport(sessionId, patch);
    return NextResponse.json({ report });
  } catch (error) {
    if (isAppError(error)) return NextResponse.json(error.toPublic(), { status: error.status });
    log.error('failed to update voice report', { detail: error instanceof Error ? error.message : String(error) });
    return NextResponse.json({ error: 'Something went wrong.' }, { status: 500 });
  }
}
