import 'server-only';
import type { Prisma } from '@/generated/prisma/client';
import { db } from '@/server/db/client';
import { NotFoundError } from '@/server/errors';
import { EMPTY_VOICE_REPORT, type VoiceReportData, type VoiceReportPatch, type VoiceReportRecord } from '../types/report';

/**
 * Stand-in for `Prisma.DbNull`.
 *
 * The generated Prisma client is not loaded at runtime in this app (the `db`
 * layer is a thin pg-compatible shim), and importing its runtime would drag a
 * WASM query compiler into every server bundle. Null still means "no value",
 * which is what the five JSON-array fields need here.
 */
const DB_NULL = null as unknown as typeof Prisma.DbNull;

/** The JSON-array fields - the ones that need the DbNull sentinel treatment below. */
const JSON_ARRAY_FIELDS = ['requiredPages', 'features', 'integrations', 'painPoints', 'goals'] as const satisfies readonly (keyof VoiceReportData)[];

/**
 * Prisma cannot tell a plain `null` meaning "no value" apart from a JSON
 * value that is literally `null` for a nullable `Json` column - it requires
 * the explicit `Prisma.DbNull` sentinel instead. Every other field on this
 * model is a plain nullable scalar, where plain `null` is exactly right, so
 * this only touches the five array fields rather than reshaping the whole
 * payload.
 */
/** Exported for session.service.ts's nested `report: { create: ... }` write, which hits the same DbNull requirement. */
export function toWriteData<T extends Partial<VoiceReportData>>(data: T) {
  const result: Record<string, unknown> = { ...data };
  for (const field of JSON_ARRAY_FIELDS) {
    if (field in result && result[field] === null) result[field] = DB_NULL;
  }
  return result;
}

/**
 * CRUD for the one report a session owns. Every field starts null - see
 * EMPTY_VOICE_REPORT's doc comment. Nothing here extracts anything from a
 * transcript; that is the AI pass Sprint 5.2 adds. `Json` columns
 * (requiredPages, features, ...) are typed as `string[] | null` at this
 * boundary and cast back to Prisma's `Json` input type on write - Prisma
 * has no way to know a JSONB column holds a string array, so the type has
 * to be asserted at exactly one place rather than at every call site.
 */

type ReportRow = Awaited<ReturnType<typeof db.voiceReport.create>>;

function toRecord(row: ReportRow): VoiceReportRecord {
  return {
    id: row.id,
    sessionId: row.sessionId,
    name: row.name,
    email: row.email,
    phone: row.phone,
    company: row.company,
    budget: row.budget,
    timeline: row.timeline,
    country: row.country,
    state: row.state,
    city: row.city,
    business: row.business,
    projectType: row.projectType,
    currentWebsite: row.currentWebsite,
    requiredPages: (row.requiredPages as string[] | null) ?? null,
    features: (row.features as string[] | null) ?? null,
    integrations: (row.integrations as string[] | null) ?? null,
    branding: row.branding,
    deadline: row.deadline,
    urgency: row.urgency,
    painPoints: (row.painPoints as string[] | null) ?? null,
    goals: (row.goals as string[] | null) ?? null,
    traffic: row.traffic,
    marketing: row.marketing,
    seo: row.seo,
    hosting: row.hosting,
    maintenance: row.maintenance,
    notes: row.notes,
    summary: row.summary,
    leadScore: row.leadScore,
    leadQuality: row.leadQuality,
    priority: row.priority,
    nextAction: row.nextAction,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

/** Create the empty report a session is given the moment it starts. Kept for backfilling; the normal path is the nested create in session.service.ts's `createVoiceSession`. */
export async function createEmptyReport(sessionId: string): Promise<VoiceReportRecord> {
  const row = await db.voiceReport.create({
    data: { sessionId, ...toWriteData(EMPTY_VOICE_REPORT) },
  });
  return toRecord(row);
}

export async function getReport(sessionId: string): Promise<VoiceReportRecord> {
  const row = await db.voiceReport.findUnique({ where: { sessionId } });
  if (!row) throw new NotFoundError('VoiceReport', sessionId);
  return toRecord(row);
}

/** Partial update - what Sprint 5.2's AI extraction, and the PATCH route, both call. */
export async function updateReport(sessionId: string, patch: VoiceReportPatch): Promise<VoiceReportRecord> {
  const row = await db.voiceReport.update({
    where: { sessionId },
    data: toWriteData(patch),
  });
  return toRecord(row);
}
