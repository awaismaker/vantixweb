import 'server-only';
import { env } from '@/server/env';
import { logger } from '@/server/logger';

/**
 * Outbound email.
 *
 * Resend is called over plain fetch rather than through its SDK. The SDK is a
 * thin wrapper over exactly this request, and avoiding it keeps one fewer
 * dependency in the server bundle and removes a package that would otherwise
 * need to be present for the app to boot without an API key.
 *
 * ---------------------------------------------------------------------------
 * WHERE THE API KEY GOES
 * ---------------------------------------------------------------------------
 * 1. Create a key at https://resend.com/api-keys
 * 2. Verify the sending domain at https://resend.com/domains
 * 3. Add to .env.local (development) and to the host's environment settings
 *    (production - Vercel: Project Settings > Environment Variables):
 *
 *        RESEND_API_KEY="re_xxxxxxxxxxxxxxxxxxxx"
 *        EMAIL_FROM="Vantage <hello@yourdomain.com>"
 *
 * Until RESEND_API_KEY is set, `sendEmail` does not fail. It logs the message -
 * including the full magic-link URL - at warn level and reports success. That
 * makes the entire sign-in flow exercisable locally with no email provider,
 * which is the difference between "auth is built" and "auth is testable".
 * ---------------------------------------------------------------------------
 */

const log = logger.child('email');

const RESEND_ENDPOINT = 'https://api.resend.com/emails';

export type SendEmailInput = {
  to: string;
  subject: string;
  html: string;
  text: string;
};

export type SendEmailResult =
  | { ok: true; id: string; delivered: boolean }
  | { ok: false; error: string };

/** True when a real provider is configured. */
export function isEmailConfigured(): boolean {
  return Boolean(env.RESEND_API_KEY);
}

export async function sendEmail({ to, subject, html, text }: SendEmailInput): Promise<SendEmailResult> {
  if (!isEmailConfigured()) {
    // Deliberately warn, not info: a production deployment reaching this branch
    // is silently not sending mail, and that should be visible in the logs.
    log.warn('no RESEND_API_KEY - email not sent, contents logged instead', {
      subject,
      // `to` and the body bypass the logger's redaction on purpose here. This
      // branch only runs without a provider, i.e. in development, and the whole
      // point is to make the magic link readable in the terminal.
      preview: text,
    });
    return { ok: true, id: 'mock-delivery', delivered: false };
  }

  try {
    const response = await fetch(RESEND_ENDPOINT, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ from: env.EMAIL_FROM, to: [to], subject, html, text }),
    });

    if (!response.ok) {
      const detail = await response.text().catch(() => response.statusText);
      log.error('resend rejected the message', { status: response.status, detail });
      return { ok: false, error: `Email provider returned ${response.status}` };
    }

    const body = (await response.json()) as { id?: string };
    log.info('email sent', { id: body.id, subject });
    return { ok: true, id: body.id ?? 'unknown', delivered: true };
  } catch (error) {
    log.error('email transport failed', { detail: error instanceof Error ? error.message : String(error) });
    return { ok: false, error: 'Email could not be sent.' };
  }
}
