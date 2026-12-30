import 'server-only';
import { createHash } from 'node:crypto';
import type { Prisma, PrismaClient } from '@/generated/prisma/client';
import { db } from '@/server/db/client';
import { env } from '@/server/env';
import { logger } from '@/server/logger';

/**
 * Compliance audit log: who did what, to which record, from where, and what
 * changed. Distinct from LeadEvent, which is the user-facing per-lead
 * timeline — this is the broader record the instructions require never be
 * deleted, generic across entity types so it is ready for the CMS and
 * settings work later sprints will add.
 *
 * `action` is governed by this TypeScript union rather than a database enum
 * (see the schema comment on AuditLog for why), which is also why this file,
 * not a migration, is where a new admin action type gets added.
 */

const log = logger.child('audit');

export type AuditAction =
  | 'lead.status_changed'
  | 'lead.assigned'
  | 'lead.unassigned'
  | 'lead.note_added'
  | 'lead.note_edited'
  | 'lead.archived'
  | 'lead.restored'
  | 'lead.deleted'
  | 'lead.restored_from_trash'
  | 'lead.marked_read'
  | 'lead.marked_unread'
  | 'lead.exported'
  | 'lead.imported';

export type RecordAuditInput = {
  actorId: string | null;
  actorEmail: string | null;
  action: AuditAction;
  entityType: string;
  entityId: string;
  ip?: string | null;
  before?: unknown;
  after?: unknown;
};

/** Same hash, same salt as Lead.ipHash — an audit trail is a security record, not a public one. */
function hashIp(ip: string | null | undefined): string | null {
  if (!ip || !env.LEAD_IP_HASH_SALT) return null;
  return createHash('sha256').update(`${env.LEAD_IP_HASH_SALT}:${ip}`).digest('hex');
}

/**
 * Records an audit entry.
 *
 * Accepts an optional transaction client so callers that need the audit row
 * to commit atomically with the change it describes can pass `tx`; callers
 * for whom that atomicity does not matter (an export, which changes nothing)
 * can omit it and write against the default client. Either way this never
 * throws into the caller — an audit-log write failing must not roll back or
 * fail the operation it is recording, only be logged loudly so someone
 * notices the log itself is unhealthy.
 */
export async function recordAudit(
  input: RecordAuditInput,
  client: PrismaClient | Prisma.TransactionClient = db,
): Promise<void> {
  try {
    await client.auditLog.create({
      data: {
        actorId: input.actorId,
        actorEmail: input.actorEmail,
        action: input.action,
        entityType: input.entityType,
        entityId: input.entityId,
        ipHash: hashIp(input.ip),
        before: (input.before ?? undefined) as Prisma.InputJsonValue | undefined,
        after: (input.after ?? undefined) as Prisma.InputJsonValue | undefined,
      },
    });
  } catch (error) {
    log.error('failed to write audit entry — the underlying action still succeeded', {
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId,
      detail: error instanceof Error ? error.message : String(error),
    });
  }
}

export type ListAuditLogOptions = {
  entityType?: string;
  entityId?: string;
  take?: number;
};

export async function listAuditLog({ entityType, entityId, take = 20 }: ListAuditLogOptions) {
  return db.auditLog.findMany({
    where: {
      ...(entityType ? { entityType } : {}),
      ...(entityId ? { entityId } : {}),
    },
    orderBy: { createdAt: 'desc' },
    take: Math.min(Math.max(take, 1), 200),
  });
}
