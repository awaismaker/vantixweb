import 'server-only';
import { z } from 'zod';
import { LeadEventType, LeadKind, LeadStatus } from '@/generated/prisma/enums';
import { db } from '@/server/db/client';
import { env } from '@/server/env';
import { logger } from '@/server/logger';
import { recordAudit } from '@/server/services/audit.service';
import { hashIp, type Actor } from '@/server/services/lead.service';

/**
 * CSV import.
 *
 * A hand-rolled parser rather than a dependency: RFC 4180 quoting (commas and
 * newlines inside quoted fields, doubled quotes as an escape) is about thirty
 * lines of code, and contact/lead data is not pathological enough to justify
 * a library for it.
 *
 * "Skip duplicates" is interpreted as "skip a row whose email already exists
 * anywhere in the leads table" — the simplest rule that matches what an
 * operator actually means by re-importing a CSV that overlaps a previous one,
 * and the one least likely to surprise them with a duplicate contact record.
 */

const log = logger.child('lead-import');

const IMPORT_ROW_CAP = 5000;

function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let field = '';
  let row: string[] = [];
  let inQuotes = false;

  // Normalise line endings up front so \r\n and \n behave identically inside the loop.
  const input = text.replace(/\r\n/g, '\n');

  for (let i = 0; i < input.length; i++) {
    const char = input[i];

    if (inQuotes) {
      if (char === '"') {
        if (input[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += char;
      }
      continue;
    }

    if (char === '"') {
      inQuotes = true;
    } else if (char === ',') {
      row.push(field);
      field = '';
    } else if (char === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += char;
    }
  }

  // Final field/row, for a file with no trailing newline.
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  return rows.filter((r) => r.some((cell) => cell.trim() !== ''));
}

const importRowSchema = z.object({
  name: z.string().trim().min(1),
  email: z.email().toLowerCase(),
  company: z.string().trim().optional(),
  phone: z.string().trim().optional(),
  website: z.string().trim().optional(),
  budget: z.string().trim().optional(),
  message: z.string().trim().optional(),
});

type ImportTransaction = {
  lead: { create: (args: { data: Record<string, unknown> }) => Promise<{ id: string }> };
  leadEvent: { create: (args: { data: Record<string, unknown> }) => Promise<unknown> };
};

export type ImportReport = {
  imported: number;
  skipped: number;
  errors: { row: number; message: string }[];
};

/**
 * Imports rows from CSV text. Expects a header row containing at least `name`
 * and `email`; `company`, `phone`, `website`, `budget` and `message` are
 * recognised if present, in any column order.
 */
export async function importLeadsFromCsv(csvText: string, actor: Actor): Promise<ImportReport> {
  const table = parseCsv(csvText);
  if (table.length === 0) {
    return { imported: 0, skipped: 0, errors: [{ row: 0, message: 'The file is empty.' }] };
  }

  const header = table[0]!.map((h) => h.trim().toLowerCase());
  const dataRows = table.slice(1, IMPORT_ROW_CAP + 1);

  const report: ImportReport = { imported: 0, skipped: 0, errors: [] };
  const seenInThisBatch = new Set<string>();

  for (let i = 0; i < dataRows.length; i++) {
    const rowNumber = i + 2; // account for the header row and 1-indexing
    const cells = dataRows[i]!;
    const record: Record<string, string> = {};
    header.forEach((key, col) => {
      record[key] = cells[col]?.trim() ?? '';
    });

    const parsed = importRowSchema.safeParse(record);
    if (!parsed.success) {
      const message = z.flattenError(parsed.error).fieldErrors;
      report.errors.push({ row: rowNumber, message: Object.values(message).flat().join('; ') || 'Invalid row.' });
      continue;
    }

    const email = parsed.data.email;

    if (seenInThisBatch.has(email)) {
      report.skipped++;
      continue;
    }
    seenInThisBatch.add(email);

    const alreadyExists = await db.lead.findFirst({ where: { email }, select: { id: true } });
    if (alreadyExists) {
      report.skipped++;
      continue;
    }

    try {
      await db.$transaction(async (tx: ImportTransaction) => {
        const created = await tx.lead.create({
          data: {
            kind: LeadKind.PROJECT_ENQUIRY,
            status: LeadStatus.NEW,
            name: parsed.data.name,
            email,
            company: parsed.data.company || null,
            phone: parsed.data.phone || null,
            website: parsed.data.website || null,
            budget: parsed.data.budget || null,
            message: parsed.data.message || null,
            source: 'csv-import',
            payload: {},
            ipHash: hashIp(null),
            retentionExpiresAt: (() => {
              const d = new Date();
              d.setMonth(d.getMonth() + env.LEAD_RETENTION_MONTHS);
              return d;
            })(),
          },
        });

        await tx.leadEvent.create({
          data: {
            leadId: created.id,
            type: LeadEventType.IMPORTED,
            meta: { row: rowNumber },
            actorEmail: actor.email,
          },
        });
      });
      report.imported++;
    } catch (error) {
      report.errors.push({
        row: rowNumber,
        message: error instanceof Error ? error.message : 'Could not save this row.',
      });
    }
  }

  await recordAudit({
    actorId: actor.id,
    actorEmail: actor.email,
    action: 'lead.imported',
    entityType: 'Lead',
    entityId: 'bulk-import',
    after: { imported: report.imported, skipped: report.skipped, errorCount: report.errors.length },
  });

  log.info('csv import complete', report);
  return report;
}
