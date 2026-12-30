import 'server-only';
import { db } from '@/server/db/client';
import { RateLimitError } from '@/server/errors';
import { logger } from '@/server/logger';

/**
 * Anti-spam pipeline for public form intake.
 *
 * Two different mechanisms are deliberately kept separate:
 *
 *  - Rate limiting is a hard gate. Exceeding it throws before anything is
 *    written to the database, and the visitor sees a 429-style message.
 *  - Spam scoring is a soft classifier. It never blocks a submission; it
 *    decides whether the resulting lead starts life as NEW or SPAM, so a
 *    borderline case is still captured and reviewable rather than silently
 *    dropped. False positives in a hard block lose a real customer; false
 *    positives in a soft score just mean one more row in the Spam filter.
 *
 * No Redis/Upstash dependency: rate limiting is backed by the `leads` table
 * itself via ipHash, which already exists for exactly this kind of
 * correlation. That is enough at the traffic volume a single agency's contact
 * form receives; a high-traffic consumer product would need a dedicated store.
 */

const log = logger.child('spam');

/* ---------------------------------------------------------------------------
 * Rate limiting
 * ------------------------------------------------------------------------- */

const RATE_LIMITS = {
  /** Per IP hash: short burst window, catches a script hammering the form. */
  burst: { windowMinutes: 5, max: 3 },
  /** Per IP hash: daily ceiling, catches a slower drip. */
  daily: { windowMinutes: 24 * 60, max: 15 },
  /**
   * Per email, used when no ipHash is available (LEAD_IP_HASH_SALT unset, or
   * the caller could not read a client IP) so rate limiting still functions
   * rather than silently doing nothing.
   */
  perEmailDaily: { windowMinutes: 24 * 60, max: 5 },
} as const;

async function countRecent(where: { ipHash?: string; email?: string }, windowMinutes: number): Promise<number> {
  const since = new Date(Date.now() - windowMinutes * 60_000);
  return db.lead.count({
    where: {
      ...where,
      createdAt: { gte: since },
    },
  });
}

/**
 * Throws RateLimitError if the caller has exceeded any configured threshold.
 * A no-op (not a silent pass) when neither an IP hash nor an email is
 * available — that combination should not occur in practice, since email is
 * always required by the business schema before this runs.
 */
export async function enforceRateLimit({ ipHash, email }: { ipHash: string | null; email: string }): Promise<void> {
  if (ipHash) {
    const [burst, daily] = await Promise.all([
      countRecent({ ipHash }, RATE_LIMITS.burst.windowMinutes),
      countRecent({ ipHash }, RATE_LIMITS.daily.windowMinutes),
    ]);

    if (burst >= RATE_LIMITS.burst.max) {
      log.warn('rate limited (burst)', { count: burst });
      throw new RateLimitError(RATE_LIMITS.burst.windowMinutes * 60);
    }
    if (daily >= RATE_LIMITS.daily.max) {
      log.warn('rate limited (daily)', { count: daily });
      throw new RateLimitError(60 * 60);
    }
    return;
  }

  // Fallback: no IP signal available, key on the normalised email instead.
  const perEmail = await countRecent({ email }, RATE_LIMITS.perEmailDaily.windowMinutes);
  if (perEmail >= RATE_LIMITS.perEmailDaily.max) {
    log.warn('rate limited (per-email fallback)', { count: perEmail });
    throw new RateLimitError(60 * 60);
  }
}

/* ---------------------------------------------------------------------------
 * Duplicate detection
 * ------------------------------------------------------------------------- */

const DUPLICATE_WINDOW_MINUTES = 2;

/**
 * Finds a near-identical submission from the last couple of minutes.
 *
 * Scoped narrowly (same email, same kind, same message) on purpose: this
 * exists to make an accidental double-click idempotent, not to reject a
 * genuine second enquiry from someone who already contacted us last month —
 * that is a returning lead, not spam, and the lead detail page surfaces their
 * history instead of blocking them.
 */
export async function findRecentDuplicate(input: {
  email: string;
  kind: 'PROJECT_ENQUIRY' | 'DISCOVERY_CALL';
  message?: string | null;
}) {
  const since = new Date(Date.now() - DUPLICATE_WINDOW_MINUTES * 60_000);
  return db.lead.findFirst({
    where: {
      email: input.email,
      kind: input.kind,
      message: input.message || null,
      createdAt: { gte: since },
    },
    orderBy: { createdAt: 'desc' },
  });
}

/* ---------------------------------------------------------------------------
 * Spam scoring
 * ------------------------------------------------------------------------- */

/** Threshold at or above which a lead is created directly with status SPAM. */
export const SPAM_STATUS_THRESHOLD = 70;

const DISPOSABLE_EMAIL_DOMAINS = new Set([
  'mailinator.com',
  'guerrillamail.com',
  'guerrillamail.info',
  '10minutemail.com',
  '10minutemail.net',
  'tempmail.com',
  'temp-mail.org',
  'throwawaymail.com',
  'yopmail.com',
  'trashmail.com',
  'sharklasers.com',
  'dispostable.com',
  'getnada.com',
  'maildrop.cc',
  'fakeinbox.com',
  'mintemail.com',
  'mytemp.email',
]);

export function isDisposableEmail(email: string): boolean {
  const domain = email.split('@')[1]?.toLowerCase();
  return Boolean(domain && DISPOSABLE_EMAIL_DOMAINS.has(domain));
}

export type SpamSignal = { reason: string; weight: number };

/**
 * Scores a submission from 0 (clean) upward. Nothing here is a hard reject;
 * see SPAM_STATUS_THRESHOLD for the only place the score changes behaviour.
 */
export function scoreSubmission(input: {
  email: string;
  message?: string | null;
  /** ms between the form rendering and the server receiving the submission. */
  elapsedMs: number | null;
  honeypotFilled: boolean;
}): { score: number; signals: SpamSignal[] } {
  const signals: SpamSignal[] = [];

  if (input.honeypotFilled) {
    // A filled honeypot is conclusive on its own; nothing else needs weighing.
    return { score: 100, signals: [{ reason: 'honeypot field was filled', weight: 100 }] };
  }

  if (input.elapsedMs !== null && input.elapsedMs >= 0 && input.elapsedMs < 2500) {
    signals.push({ reason: 'submitted implausibly fast', weight: 40 });
  }

  if (isDisposableEmail(input.email)) {
    signals.push({ reason: 'disposable email domain', weight: 50 });
  }

  const linkCount = (input.message?.match(/https?:\/\//gi) ?? []).length;
  if (linkCount >= 3) {
    signals.push({ reason: 'message contains multiple links', weight: 30 });
  }

  const score = Math.min(100, signals.reduce((sum, s) => sum + s.weight, 0));
  return { score, signals };
}
