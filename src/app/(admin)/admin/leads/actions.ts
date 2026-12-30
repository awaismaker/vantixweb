'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import type { LeadStatus } from '@/generated/prisma/enums';
import { requirePermission } from '@/server/auth/rbac';
import { isAppError } from '@/server/errors';
import { logger } from '@/server/logger';
import * as leadService from '@/server/services/lead.service';
import { importLeadsFromCsv, type ImportReport } from '@/server/services/lead-import.service';

const log = logger.child('leads-actions');

export type { LeadStatus } from '@/generated/prisma/enums';

export type ActionResult = { ok: true } | { ok: false; message: string };

function toResult(error: unknown, fallback: string): ActionResult {
  if (isAppError(error)) return { ok: false, message: error.toPublic().message };
  log.error('unexpected failure in a leads admin action', {
    detail: error instanceof Error ? error.message : String(error),
  });
  return { ok: false, message: fallback };
}

function revalidateLead(leadId: string) {
  revalidatePath('/admin/leads');
  revalidatePath(`/admin/leads/${leadId}`);
  revalidatePath('/admin');
}

export async function changeLeadStatusAction(leadId: string, status: LeadStatus): Promise<ActionResult> {
  const session = await requirePermission('leads:status');
  try {
    await leadService.updateLeadStatus(leadId, status, session.user.email ?? undefined);
    revalidateLead(leadId);
    return { ok: true };
  } catch (error) {
    return toResult(error, 'Could not update the status. Please try again.');
  }
}

export async function assignLeadAction(leadId: string, assigneeId: string | null): Promise<ActionResult> {
  const session = await requirePermission('leads:assign');
  try {
    await leadService.assignLead(leadId, assigneeId, {
      id: session.user.id,
      email: session.user.email ?? '',
      name: session.user.name,
    });
    revalidateLead(leadId);
    return { ok: true };
  } catch (error) {
    return toResult(error, 'Could not update the assignment. Please try again.');
  }
}

export async function archiveLeadAction(leadId: string): Promise<ActionResult> {
  const session = await requirePermission('leads:archive');
  try {
    await leadService.archiveLead(leadId, { id: session.user.id, email: session.user.email ?? '', name: session.user.name });
    revalidateLead(leadId);
    return { ok: true };
  } catch (error) {
    return toResult(error, 'Could not archive this lead. Please try again.');
  }
}

export async function restoreLeadFromArchive(leadId: string): Promise<ActionResult> {
  const session = await requirePermission('leads:archive');
  try {
    await leadService.restoreLeadFromArchive(leadId, {
      id: session.user.id,
      email: session.user.email ?? '',
      name: session.user.name,
    });
    revalidateLead(leadId);
    return { ok: true };
  } catch (error) {
    return toResult(error, 'Could not restore this lead. Please try again.');
  }
}

export async function restoreLeadAction(leadId: string): Promise<ActionResult> {
  return restoreLeadFromArchive(leadId);
}

export async function deleteLeadAction(leadId: string): Promise<ActionResult> {
  const session = await requirePermission('leads:delete');
  try {
    await leadService.deleteLead(leadId, { id: session.user.id, email: session.user.email ?? '', name: session.user.name });
    revalidateLead(leadId);
    return { ok: true };
  } catch (error) {
    return toResult(error, 'Could not delete this lead. Please try again.');
  }
}

export async function restoreDeletedLeadAction(leadId: string): Promise<ActionResult> {
  const session = await requirePermission('leads:delete');
  try {
    await leadService.restoreDeletedLead(leadId, {
      id: session.user.id,
      email: session.user.email ?? '',
      name: session.user.name,
    });
    revalidateLead(leadId);
    return { ok: true };
  } catch (error) {
    return toResult(error, 'Could not restore this lead. Please try again.');
  }
}

export async function markReadAction(leadId: string, read: boolean): Promise<ActionResult> {
  const session = await requirePermission('leads:read');
  try {
    await leadService.markLeadRead(leadId, read, {
      id: session.user.id,
      email: session.user.email ?? '',
      name: session.user.name,
    });
    revalidateLead(leadId);
    return { ok: true };
  } catch (error) {
    return toResult(error, 'Could not update the read status. Please try again.');
  }
}

export type BulkActionResult = { ok: true; succeeded: number; failed: number } | { ok: false; message: string };

export async function bulkChangeStatusAction(leadIds: string[], status: LeadStatus): Promise<BulkActionResult> {
  const session = await requirePermission('leads:status');
  let succeeded = 0;
  let failed = 0;
  for (const id of leadIds) {
    try {
      await leadService.updateLeadStatus(id, status, session.user.email ?? undefined);
      succeeded++;
    } catch {
      failed++;
    }
  }
  revalidatePath('/admin/leads');
  revalidatePath('/admin');
  return { ok: true, succeeded, failed };
}

export async function bulkArchiveAction(leadIds: string[]): Promise<BulkActionResult> {
  const session = await requirePermission('leads:archive');
  const actor = { id: session.user.id, email: session.user.email ?? '', name: session.user.name };
  let succeeded = 0;
  let failed = 0;
  for (const id of leadIds) {
    try {
      await leadService.archiveLead(id, actor);
      succeeded++;
    } catch {
      failed++;
    }
  }
  revalidatePath('/admin/leads');
  revalidatePath('/admin');
  return { ok: true, succeeded, failed };
}

export async function bulkDeleteAction(leadIds: string[]): Promise<BulkActionResult> {
  const session = await requirePermission('leads:delete');
  const actor = { id: session.user.id, email: session.user.email ?? '', name: session.user.name };
  let succeeded = 0;
  let failed = 0;
  for (const id of leadIds) {
    try {
      await leadService.deleteLead(id, actor);
      succeeded++;
    } catch {
      failed++;
    }
  }
  revalidatePath('/admin/leads');
  revalidatePath('/admin');
  return { ok: true, succeeded, failed };
}

/* ------------------------------------------------------------------------- *
 * Notes
 * ------------------------------------------------------------------------- */

export type NoteFormState =
  | { status: 'idle' }
  | { status: 'success' }
  | { status: 'error'; message: string };

const noteSchema = z
  .string()
  .trim()
  .min(1, 'Write something first.')
  .max(4000, 'That note is too long (4000 characters max).');

function readNote(formData: FormData): { ok: true; content: string } | { ok: false; message: string } {
  const parsed = noteSchema.safeParse(formData.get('content') ?? '');
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? 'Write something first.' };
  }
  return { ok: true, content: parsed.data };
}

export async function addNoteAction(
  leadId: string,
  _previous: NoteFormState,
  formData: FormData,
): Promise<NoteFormState> {
  const session = await requirePermission('leads:notes');
  const note = readNote(formData);
  if (!note.ok) return { status: 'error', message: note.message };

  try {
    await leadService.addLeadNote(leadId, note.content, {
      id: session.user.id,
      email: session.user.email ?? '',
      name: session.user.name,
    });
    revalidateLead(leadId);
    return { status: 'success' };
  } catch (error) {
    if (isAppError(error)) return { status: 'error', message: error.toPublic().message };
    log.error('failed to add a lead note', {
      detail: error instanceof Error ? error.message : String(error),
    });
    return { status: 'error', message: 'Could not add the note. Please try again.' };
  }
}

export async function editNoteAction(
  noteId: string,
  leadId: string,
  _previous: NoteFormState,
  formData: FormData,
): Promise<NoteFormState> {
  const session = await requirePermission('leads:notes');
  const note = readNote(formData);
  if (!note.ok) return { status: 'error', message: note.message };

  try {
    await leadService.editLeadNote(
      noteId,
      note.content,
      { id: session.user.id, email: session.user.email ?? '', name: session.user.name },
      session.user.role === 'OWNER',
    );
    revalidateLead(leadId);
    return { status: 'success' };
  } catch (error) {
    const message = isAppError(error)
      ? error.toPublic().message
      : 'Could not save the note. Please try again.';
    log.error('failed to edit a lead note', {
      detail: error instanceof Error ? error.message : String(error),
    });
    return { status: 'error', message };
  }
}

/* ------------------------------------------------------------------------- *
 * CSV import
 * ------------------------------------------------------------------------- */

export type ImportFormState =
  | { status: 'idle' }
  | { status: 'success'; report: ImportReport }
  | { status: 'error'; message: string };

const MAX_IMPORT_BYTES = 5 * 1024 * 1024;

export async function importCsvAction(
  _previous: ImportFormState,
  formData: FormData,
): Promise<ImportFormState> {
  const session = await requirePermission('leads:import');

  const file = formData.get('file');
  if (!(file instanceof File) || file.size === 0) {
    return { status: 'error', message: 'Choose a CSV file to import.' };
  }
  if (file.size > MAX_IMPORT_BYTES) {
    return { status: 'error', message: 'That file is larger than 5 MB. Split it into smaller imports.' };
  }

  try {
    const text = await file.text();
    const report = await importLeadsFromCsv(text, {
      id: session.user.id,
      email: session.user.email ?? '',
      name: session.user.name,
    });
    revalidatePath('/admin/leads');
    revalidatePath('/admin');
    return { status: 'success', report };
  } catch (error) {
    log.error('CSV import failed', {
      detail: error instanceof Error ? error.message : String(error),
    });
    return {
      status: 'error',
      message: isAppError(error)
        ? error.toPublic().message
        : 'Could not import that file. Check the format and try again.',
    };
  }
}