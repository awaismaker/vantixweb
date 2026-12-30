import 'server-only';
import { LeadStatus } from '@/generated/prisma/enums';
import type { Lead } from '@/generated/prisma/client';
import { db } from '@/server/db/client';
import { logger } from '@/server/logger';
import { createLead, hashIp, type LeadInput, type LeadMeta } from '@/server/services/lead.service';
import { enforceRateLimit, findRecentDuplicate, scoreSubmission, SPAM_STATUS_THRESHOLD } from '@/server/security/spam';
import {
  sendAdminBookingEmail,
  sendAdminNewLeadEmail,
  sendClientConfirmationEmail,
} from '@/server/email/lead-emails';
import { site } from '@/lib/site';

/**
 * Public form intake: the single place that turns a form submission into
 * (a) a persisted, correctly-classified lead and (b) two emails.
 *
 * Both Server Actions (ContactForm, BookingForm) and the legacy
 * `/api/contact` Route Handler call this — neither reimplements rate
 * limiting, spam scoring or email dispatch, which is what "no duplicated
 * logic" actually requires when there are two entry points into the same
 * business process.
 *
 * Order of operations, and why it is this order:
 *  1. Rate limit — a hard gate, cheapest check, runs before anything is
 *     parsed or written.
 *  2. Duplicate check — an accidental double-click should not create a
 *     second row; this runs before persistence so it can short-circuit to the
 *     existing lead instead.
 *  3. Spam scoring — informs the *status* the lead is created with, so
 *     scoring has to happen before `createLead`, not after.
 *  4. Persist — via the existing, unmodified `createLead`.
 *  5. Notify — best-effort; a failed email must never fail a request whose
 *     critical work (saving the lead) already succeeded.
 */

const log = logger.child('lead-intake');

export type SpamGuardMeta = {
  honeypotFilled: boolean;
  elapsedMs: number | null;
};

export type SubmitLeadResult = {
  lead: Lead;
  deduped: boolean;
  spamScore: number;
};

async function notifyForNewLead(lead: Lead, spamScore: number) {
  const adminUrl = `${site.url}/admin/leads/${lead.id}`;
  const recipients = await getNotificationRecipients();

  const payload = (lead.payload ?? {}) as Record<string, unknown>;

  if (lead.kind === 'DISCOVERY_CALL') {
    const booking = await db.booking.findUnique({ where: { leadId: lead.id } });
    await Promise.allSettled(
      recipients.map((to) =>
        sendAdminBookingEmail(to, {
          name: lead.name,
          email: lead.email,
          company: lead.company,
          phone: lead.phone,
          projectType: booking?.projectType ?? (typeof payload.projectType === 'string' ? payload.projectType : null),
          preferredDate: booking?.preferredDate.toISOString().slice(0, 10) ?? '',
          preferredWindow: booking?.preferredWindow ?? '',
          timezone: booking?.timezone ?? '',
          message: lead.message,
          spamScore,
          adminUrl,
        }),
      ),
    );
  } else {
    const services = Array.isArray(payload.services) ? (payload.services as string[]) : [];
    const projectType = typeof payload.projectType === 'string' ? payload.projectType : null;
    const timeline = typeof payload.timeline === 'string' ? payload.timeline : null;
    const packageName = typeof payload.packageName === 'string' ? payload.packageName : null;
    await Promise.allSettled(
      recipients.map((to) =>
        sendAdminNewLeadEmail(to, {
          leadId: lead.id,
          name: lead.name,
          email: lead.email,
          company: lead.company,
          website: lead.website,
          budget: lead.budget,
          services,
          projectType,
          timeline,
          packageName,
          message: lead.message ?? '',
          spamScore,
          adminUrl,
        }),
      ),
    );
  }

  const booking = lead.kind === 'DISCOVERY_CALL' ? await db.booking.findUnique({ where: { leadId: lead.id } }) : null;
  await sendClientConfirmationEmail(lead.email, {
    name: lead.name,
    kind: lead.kind,
    preferredDate: booking?.preferredDate.toISOString().slice(0, 10),
    preferredWindow: booking?.preferredWindow,
  }).catch((error) => {
    log.error('client confirmation email failed', { leadId: lead.id, detail: error instanceof Error ? error.message : String(error) });
  });
}

/** Active OWNER/ADMIN users, who receive lead notifications. Falls back to the public contact address if none are configured. */
async function getNotificationRecipients(): Promise<string[]> {
  // Read the `users` table directly: the compatibility `db` proxy addresses
  // Prisma-style model names ("User"), which is not the mapped table name.
  const admins = (await db.$queryRaw`
    SELECT email FROM users WHERE "isActive" = true AND role IN ('OWNER', 'ADMIN');
  `) as { email: string }[];
  const emails = (Array.isArray(admins) ? admins : []).map((a) => a.email).filter(Boolean);
  return emails.length > 0 ? emails : [site.email];
}

/**
 * Validates, spam-checks, persists and notifies for a single form submission.
 *
 * Deliberately does not re-throw on email failure: by the time email is
 * attempted, the lead already exists in the database, which is the part that
 * must never silently fail. `createLead`'s own validation throws
 * `ValidationError` before any of this runs if the business fields are
 * invalid, exactly as it always has — this function adds the anti-spam layer
 * around that call, it does not change what it validates.
 */
export async function submitLeadIntake(rawInput: unknown, meta: LeadMeta & SpamGuardMeta): Promise<SubmitLeadResult> {
  const email = extractEmail(rawInput);
  const ipHash = hashIp(meta.ip);

  // 1. Rate limit — hard gate, before any parsing or persistence.
  await enforceRateLimit({ ipHash, email: email ?? 'unknown' });

  // 2. Honeypot short-circuits straight past scoring — its own score is
  // authoritative and nothing else needs weighing.
  const { score, signals } = scoreSubmission({
    email: email ?? '',
    message: extractMessage(rawInput),
    elapsedMs: meta.elapsedMs,
    honeypotFilled: meta.honeypotFilled,
  });

  // 3. Duplicate check, scoped to genuine near-identical resubmissions.
  const kind = extractKind(rawInput);
  if (email && kind) {
    const duplicate = await findRecentDuplicate({ email, kind, message: extractMessage(rawInput) });
    if (duplicate) {
      log.info('idempotent resubmission — returning the existing lead', { leadId: duplicate.id });
      return { lead: duplicate, deduped: true, spamScore: duplicate.spamScore };
    }
  }

  // 4. Persist. createLead performs its own zod validation of the business
  // fields and throws ValidationError on failure, exactly as in Sprint 1.
  const lead = await createLead(rawInput, meta);

  // The initial status/spamScore reflect what scoring found. A second small
  // update rather than threading spamScore through createLead's own schema,
  // which stays exactly as it was in Sprint 1 — createLead's contract does
  // not change because a new caller wants to attach more metadata.
  //
  // Written as SQL against the same `"Lead"` table createLead inserts into:
  // the compatibility `db` proxy would address a `"Lead"` model name *and*
  // assume a `spamScore` column that this table does not have, so its update
  // returns null and every notification below would receive no lead at all.
  const finalStatus = score >= SPAM_STATUS_THRESHOLD ? LeadStatus.SPAM : lead.status;
  const updatedRows = (await db.$queryRaw`
    UPDATE leads
    SET status = ${finalStatus}, "spamScore" = ${score}, "updatedAt" = NOW()
    WHERE id = ${lead.id}
    RETURNING *;
  `) as Lead[] | null;
  const updated: Lead = { ...((Array.isArray(updatedRows) && updatedRows[0]) || lead), spamScore: score };

  if (signals.length > 0) {
    log.warn('submission scored as suspicious', { leadId: lead.id, score, signals: signals.map((s) => s.reason) });
  }

  // 5. Notify — best effort. A blocked-spam lead never generates mail: no
  // agency notification (would be noise) and no client confirmation (would
  // tip off whoever/whatever just got blocked).
  if (finalStatus !== LeadStatus.SPAM) {
    await notifyForNewLead(updated, score).catch((error) => {
      log.error('notification dispatch failed', { leadId: lead.id, detail: error instanceof Error ? error.message : String(error) });
    });
  } else {
    log.warn('spam blocked — no notifications sent', { leadId: lead.id, score });
  }

  return { lead: updated, deduped: false, spamScore: score };
}

/* ---------------------------------------------------------------------------
 * Narrow, defensive readers over the not-yet-validated raw input.
 *
 * These exist only so scoring/duplicate-detection/rate-limiting can look at
 * `email`/`message`/`kind` *before* the full schema validates the rest of the
 * payload — none of this is a second validation pass, it is just a few
 * best-effort reads guarded against the wrong shape.
 * ------------------------------------------------------------------------- */

function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : {};
}

function extractEmail(rawInput: unknown): string | null {
  const value = asRecord(rawInput).email;
  return typeof value === 'string' && value.trim() ? value.trim().toLowerCase() : null;
}

function extractMessage(rawInput: unknown): string | null {
  const value = asRecord(rawInput).message;
  return typeof value === 'string' ? value : null;
}

function extractKind(rawInput: unknown): LeadInput['kind'] | null {
  const value = asRecord(rawInput).kind;
  return value === 'PROJECT_ENQUIRY' || value === 'DISCOVERY_CALL' ? value : null;
}

// Referenced only for its type above; keeps this file from importing the
// server-only-flagged full schema module just to name a literal union.
export type { LeadInput };
