import 'server-only';
import type { LeadKind, LeadStatus } from '@/generated/prisma/client';
import { db } from '@/server/db/client';
import { fromPrismaError } from '@/server/errors';
import { logger } from '@/server/logger';
import { recordAudit } from '@/server/services/audit.service';
import { searchLeads, type SearchLeadsOptions } from '@/server/services/lead-search.service';
import type { Actor } from '@/server/services/lead.service';

/**
 * Bulk export: CSV and JSON, either the current filtered view or an explicit
 * set of selected ids.
 *
 * A single AuditLog entry is written per export call (count + filters), not
 * one LeadEvent per exported lead. Recording "exported" on the timeline of
 * every one of a few thousand rows in a bulk export would flood each of those
 * leads' individual histories with a bulk operation that was never about them
 * specifically; the audit log is where "someone exported N leads on this
 * date" belongs.
 */

const log = logger.child('lead-export');

const EXPORT_ROW_CAP = 10_000;

const CSV_COLUMNS = [
  'id',
  'kind',
  'status',
  'name',
  'email',
  'phone',
  'company',
  'website',
  'budget',
  'projectType',
  'services',
  'message',
  'source',
  'spamScore',
  'isRead',
  'assignedTo',
  'createdAt',
  'updatedAt',
] as const;

type ExportRow = Record<(typeof CSV_COLUMNS)[number], string>;

/**
 * The fields an export row actually needs, independent of which query
 * produced it. `fetchRows` normalises both the "selected ids" path (a direct
 * `db.lead.findMany`) and the "current filters" path (`searchLeads`, which
 * selects a narrower `assignedTo` shape) into this one shape, so `toExportRow`
 * has a single, explicit contract instead of inferring it from whichever
 * query happened to run.
 */
type ExportSourceLead = {
  id: string;
  kind: LeadKind;
  status: LeadStatus;
  name: string;
  email: string;
  phone: string | null;
  company: string | null;
  website: string | null;
  budget: string | null;
  message: string | null;
  source: string | null;
  spamScore: number;
  isRead: boolean;
  payload: unknown;
  assignedTo: { email: string } | null;
  createdAt: Date;
  updatedAt: Date;
};

function toExportRow(lead: ExportSourceLead): ExportRow {
  const payload = (lead.payload ?? {}) as { services?: string[]; projectType?: string };
  return {
    id: lead.id,
    kind: lead.kind,
    status: lead.status,
    name: lead.name,
    email: lead.email,
    phone: lead.phone ?? '',
    company: lead.company ?? '',
    website: lead.website ?? '',
    budget: lead.budget ?? '',
    projectType: payload.projectType ?? '',
    services: (payload.services ?? []).join('; '),
    message: lead.message ?? '',
    source: lead.source ?? '',
    spamScore: String(lead.spamScore),
    isRead: String(lead.isRead),
    assignedTo: lead.assignedTo?.email ?? 'Unassigned',
    createdAt: lead.createdAt.toISOString(),
    updatedAt: lead.updatedAt.toISOString(),
  };
}

async function fetchRows(ids: string[] | undefined, filters: SearchLeadsOptions | undefined): Promise<ExportSourceLead[]> {
  if (ids?.length) {
    return db.lead.findMany({
      where: { id: { in: ids } },
      include: { assignedTo: { select: { email: true } } },
      orderBy: { createdAt: 'desc' },
      take: EXPORT_ROW_CAP,
    });
  }

  // Reuses the exact same filter builder the inbox search uses, unpaginated
  // up to a safety cap — "export what I am currently looking at" behaves
  // identically to what is on screen, because it is the same query.
  const result = await searchLeads({ ...filters, page: 1, pageSize: EXPORT_ROW_CAP });
  // `searchLeads` returns the display row subset; the underlying SELECT is
  // `SELECT *`, so every export column is present at runtime.
  return result.items as unknown as ExportSourceLead[];
}

/** Wraps a field in quotes and escapes internal quotes only when the value actually needs it. */
function csvEscape(value: string): string {
  if (/[",\n\r]/.test(value)) return `"${value.replace(/"/g, '""')}"`;
  return value;
}

function toCsv(rows: ExportRow[]): string {
  const header = CSV_COLUMNS.join(',');
  const lines = rows.map((row) => CSV_COLUMNS.map((col) => csvEscape(row[col])).join(','));
  // CRLF: the conventional line ending for CSV, and what makes Excel behave.
  return [header, ...lines].join('\r\n');
}

export type ExportFormat = 'csv' | 'json';

export async function exportLeads(
  format: ExportFormat,
  options: { ids?: string[]; filters?: SearchLeadsOptions },
  actor: Actor,
): Promise<{ content: string; contentType: string; count: number }> {
  try {
    const rows = await fetchRows(options.ids, options.filters);
    const exportRows = rows.map(toExportRow);

    await recordAudit({
      actorId: actor.id,
      actorEmail: actor.email,
      action: 'lead.exported',
      entityType: 'Lead',
      entityId: options.ids?.length ? options.ids.join(',').slice(0, 500) : 'filtered-export',
      after: { format, count: exportRows.length, selectedIds: Boolean(options.ids?.length) },
    });

    log.info('leads exported', { format, count: exportRows.length, actorEmail: actor.email });

    if (format === 'json') {
      return { content: JSON.stringify(exportRows, null, 2), contentType: 'application/json', count: exportRows.length };
    }
    return { content: toCsv(exportRows), contentType: 'text/csv', count: exportRows.length };
  } catch (error) {
    throw fromPrismaError(error, 'Lead');
  }
}
