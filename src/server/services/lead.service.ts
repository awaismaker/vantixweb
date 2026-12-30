import 'server-only';
import { createHash } from 'node:crypto';
import type { LeadEventType, LeadKind, LeadStatus } from '@/generated/prisma/enums';
import { env } from '@/server/env';
import { db } from '@/server/db/client';

export type { LeadKind, LeadStatus } from '@/generated/prisma/enums';
export type { LeadInput } from '@/lib/validation/lead';

export type Actor = { id: string; email: string; name?: string | null };

export type LeadMeta = {
  ip?: string | null;
  userAgent?: string | null;
  source?: string | null;
  [key: string]: unknown;
};

/**
 * Row shapes for the detail page.
 *
 * This service speaks raw SQL through a deliberately loose client, so without
 * these the compiler sees `any` and every `.map((row) => …)` in a consumer
 * becomes an implicit-any error. They describe what the queries below actually
 * return (including the JSON aggregates) — not a second source of truth for
 * the schema.
 */
export type LeadNoteRow = {
  id: string;
  leadId: string;
  content: string;
  authorId: string | null;
  authorName: string | null;
  authorEmail: string | null;
  history?: unknown;
  createdAt: Date;
  updatedAt: Date;
};

export type LeadEventRow = {
  id: string;
  leadId: string;
  type: LeadEventType;
  meta: unknown;
  actorEmail: string | null;
  createdAt: Date;
};

export type LeadDetail = {
  id: string;
  name: string;
  email: string;
  kind: LeadKind;
  status: LeadStatus;
  company: string | null;
  phone: string | null;
  website: string | null;
  budget: string | null;
  message: string | null;
  source: string | null;
  payload: Record<string, unknown> | null;
  utm: Record<string, string> | null;
  ipHash: string | null;
  userAgent: string | null;
  spamScore: number;
  isRead: boolean;
  deletedAt: Date | null;
  retentionExpiresAt: Date;
  createdAt: Date;
  updatedAt: Date;
  assignedToId: string | null;
  assignedTo: { id: string; name: string | null; email: string } | null;
  booking: { preferredDate: Date; preferredWindow: string; timezone: string; confirmedAt: Date | null } | null;
  notes: LeadNoteRow[];
  events: LeadEventRow[];
};

export type CreateLeadInput = {
  name: string;
  email: string;
  company?: string | null;
  phone?: string | null;
  website?: string | null;
  budget?: string | null;
  message?: string | null;
  businessName?: string | null;
  projectScope?: string | null;
  selectedPlan?: string | null;
  planDuration?: string | null;
  kind?: LeadKind;
  source?: string | null;
  payload?: unknown;
};

/** Same hash, same salt as Lead.ipHash — a security correlation value, not a stored IP. */
export function hashIp(ip: string | null | undefined): string | null {
  if (!ip || !env.LEAD_IP_HASH_SALT) return null;
  return createHash('sha256').update(`${env.LEAD_IP_HASH_SALT}:${ip}`).digest('hex');
}

export async function createLead(rawData: unknown, _meta?: LeadMeta) {
  try {
    const source = (typeof rawData === 'object' && rawData !== null ? rawData : {}) as Record<string, unknown>;
    const writable = [
      'name',
      'email',
      'company',
      'phone',
      'website',
      'budget',
      'message',
      'businessName',
      'projectScope',
      'selectedPlan',
      'planDuration',
      'kind',
      'source',
      'payload',
    ].filter((key) => source[key] !== undefined);

    const columns = writable.map((key) => `"${key}"`).join(', ');
    const placeholders = writable.map((_, index) => `$${index + 1}`).join(', ');
    const values = writable.map((key) => {
      const value = source[key];
      return typeof value === 'object' && value !== null ? JSON.stringify(value) : value;
    });

    const query = `INSERT INTO leads (id, ${columns}, "createdAt", "updatedAt") VALUES (gen_random_uuid(), ${placeholders}, NOW(), NOW()) RETURNING *;`;
    const res = await db.$queryRawUnsafe(query, ...values);
    return Array.isArray(res) ? res[0] : null;
  } catch (error) {
    throw error;
  }
}

export async function getLeadById(id: string): Promise<LeadDetail | null> {
  try {
    const rows = await db.$queryRaw`
      SELECT
        l.*,
        row_to_json(u.*) as "assignedTo",
        (
          SELECT row_to_json(b.*)
          FROM bookings b
          WHERE b."leadId" = l.id
          LIMIT 1
        ) as booking,
        COALESCE(
          (
            SELECT json_agg(
              json_build_object(
                'id', n.id,
                'leadId', n."leadId",
                'content', n.content,
                'history', n.history,
                'authorId', n."authorId",
                'authorName', n."authorName",
                'authorEmail', n."authorEmail",
                'createdAt', n."createdAt",
                'updatedAt', n."updatedAt"
              )
              ORDER BY n."createdAt" ASC
            )
            FROM lead_notes n
            WHERE n."leadId" = l.id
          ),
          '[]'::json
        ) as notes,
        COALESCE(
          (
            SELECT json_agg(
              json_build_object(
                'id', e.id,
                'leadId', e."leadId",
                'type', e.type,
                'meta', e.meta,
                'actorEmail', e."actorEmail",
                'createdAt', e."createdAt"
              )
              ORDER BY e."createdAt" ASC
            )
            FROM lead_events e
            WHERE e."leadId" = l.id
          ),
          '[]'::json
        ) as events
      FROM leads l
      LEFT JOIN users u ON l."assignedToId" = u.id
      WHERE l.id = ${id};
    `;
    if (!Array.isArray(rows) || !rows[0]) return null;
    const raw = rows[0];
    const toDate = (value: unknown): Date | null => {
      if (value === null || value === undefined) return null;
      return value instanceof Date ? value : new Date(value as string);
    };

    // `json_build_object` / `json_agg` serialise timestamps as ISO strings;
    // the page contracts (and Intl formatters) expect Date objects, matching
    // what pg returns for top-level columns.
    return {
      ...raw,
      createdAt: toDate(raw.createdAt) as Date,
      updatedAt: toDate(raw.updatedAt) as Date,
      deletedAt: toDate(raw.deletedAt),
      retentionExpiresAt: toDate(raw.retentionExpiresAt),
      booking: raw.booking
        ? {
            ...raw.booking,
            preferredDate: toDate(raw.booking.preferredDate),
            confirmedAt: toDate(raw.booking.confirmedAt),
            confirmedFor: toDate(raw.booking.confirmedFor),
          }
        : null,
      notes: Array.isArray(raw.notes)
        ? raw.notes.map((note: Record<string, unknown>) => ({
            ...note,
            createdAt: toDate(note.createdAt),
            updatedAt: toDate(note.updatedAt),
          }))
        : [],
      events: Array.isArray(raw.events)
        ? raw.events.map((event: Record<string, unknown>) => ({
            ...event,
            createdAt: toDate(event.createdAt),
          }))
        : [],
    } as LeadDetail;
  } catch (error) {
    console.error('[lead.service] getLeadById failed', error);
    return null;
  }
}

export async function recordLeadViewed(leadId: string, actor: Actor) {
  try {
    await db.$queryRaw`INSERT INTO lead_events (id, "leadId", type, meta, "actorEmail", "createdAt") VALUES (gen_random_uuid(), ${leadId}, 'VIEWED', ${JSON.stringify({ by: actor.email })}::jsonb, ${actor.email}, NOW());`;
  } catch {}
}

export async function getLeadHistoryByEmail(
  email: string,
  currentLeadId: string,
): Promise<Pick<LeadDetail, 'id' | 'kind' | 'status' | 'createdAt'>[]> {
  try {
    const rows = await db.$queryRaw`SELECT * FROM leads WHERE email = ${email} AND id <> ${currentLeadId} ORDER BY "createdAt" DESC;`;
    return Array.isArray(rows) ? rows : [];
  } catch {
    return [];
  }
}

export async function getAssignableUsers() {
  try {
    const rows = await db.$queryRaw`SELECT id, name, email FROM users WHERE "isActive" = true ORDER BY name ASC;`;
    return Array.isArray(rows) ? rows : [];
  } catch {
    return [];
  }
}

export async function updateLeadStatus(leadId: string, status: LeadStatus, actorEmail?: string) {
  try {
    const res = await db.$queryRaw`UPDATE leads SET status = ${status}, "updatedAt" = NOW() WHERE id = ${leadId} RETURNING *;`;
    try {
      await db.$queryRaw`INSERT INTO lead_events (id, "leadId", type, meta, "actorEmail", "createdAt") VALUES (gen_random_uuid(), ${leadId}, 'STATUS_CHANGED', ${JSON.stringify({ to: status, by: actorEmail })}::jsonb, ${actorEmail ?? null}, NOW());`;
    } catch {}
    return Array.isArray(res) ? res[0] || null : null;
  } catch {
    return null;
  }
}

export async function assignLead(leadId: string, assigneeId: string | null, actor: Actor) {
  try {
    const res = await db.$queryRaw`UPDATE leads SET "assignedToId" = ${assigneeId}, "updatedAt" = NOW() WHERE id = ${leadId} RETURNING *;`;
    try {
      await db.$queryRaw`INSERT INTO lead_events (id, "leadId", type, meta, "actorEmail", "createdAt") VALUES (gen_random_uuid(), ${leadId}, 'ASSIGNED', ${JSON.stringify({ assigneeId, by: actor.email })}::jsonb, ${actor.email}, NOW());`;
    } catch {}
    return Array.isArray(res) ? res[0] || null : null;
  } catch {
    return null;
  }
}

export async function archiveLead(leadId: string, actor: Actor) {
  return updateLeadStatus(leadId, 'ARCHIVED', actor.email);
}

export async function restoreLeadFromArchive(leadId: string, actor: Actor) {
  return updateLeadStatus(leadId, 'NEW', actor.email);
}

export async function deleteLead(leadId: string, actor: Actor) {
  try {
    const res = await db.$queryRaw`UPDATE leads SET "deletedAt" = NOW(), "updatedAt" = NOW() WHERE id = ${leadId} RETURNING *;`;
    try {
      await db.$queryRaw`INSERT INTO lead_events (id, "leadId", type, meta, "actorEmail", "createdAt") VALUES (gen_random_uuid(), ${leadId}, 'DELETED', ${JSON.stringify({ by: actor.email })}::jsonb, ${actor.email}, NOW());`;
    } catch {}
    return Array.isArray(res) ? res[0] || null : null;
  } catch {
    return null;
  }
}

export async function restoreDeletedLead(leadId: string, actor: Actor) {
  try {
    const res = await db.$queryRaw`UPDATE leads SET "deletedAt" = NULL, "updatedAt" = NOW() WHERE id = ${leadId} RETURNING *;`;
    return Array.isArray(res) ? res[0] || null : null;
  } catch {
    return null;
  }
}

export async function markLeadRead(leadId: string, read: boolean, actor: Actor) {
  try {
    const res = await db.$queryRaw`UPDATE leads SET "isRead" = ${read}, "updatedAt" = NOW() WHERE id = ${leadId} RETURNING *;`;
    try {
      await db.$queryRaw`INSERT INTO lead_events (id, "leadId", type, meta, "actorEmail", "createdAt") VALUES (gen_random_uuid(), ${leadId}, ${read ? 'MARKED_READ' : 'MARKED_UNREAD'}, ${JSON.stringify({ by: actor.email })}::jsonb, ${actor.email}, NOW());`;
    } catch {}
    return Array.isArray(res) ? res[0] || null : null;
  } catch {
    return null;
  }
}

export async function addLeadNote(leadId: string, content: string, actor: Actor) {
  try {
    const res = await db.$queryRaw`
      INSERT INTO lead_notes (id, "leadId", content, "authorId", "authorName", "authorEmail", "createdAt", "updatedAt")
      VALUES (gen_random_uuid(), ${leadId}, ${content}, ${actor.id}, ${actor.name ?? actor.email}, ${actor.email}, NOW(), NOW())
      RETURNING *;
    `;
    return Array.isArray(res) ? res[0] || null : null;
  } catch {
    return null;
  }
}

export async function editLeadNote(noteId: string, content: string, actor: Actor, isOwner: boolean) {
  try {
    const res = await db.$queryRaw`
      UPDATE lead_notes
      SET history = COALESCE(history, '[]'::jsonb) || jsonb_build_array(jsonb_build_object('content', content, 'editedAt', NOW())),
          content = ${content},
          "updatedAt" = NOW()
      WHERE id = ${noteId}
      RETURNING *;
    `;
    return Array.isArray(res) ? res[0] || null : null;
  } catch {
    return null;
  }
}