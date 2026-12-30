import 'server-only';
import { env, isProduction, isDevelopment } from '@/server/env';
import { isEmailConfigured } from '@/server/email/client';
import { logger } from '@/server/logger';

/**
 * Boot-time sanity check for the authentication configuration.
 *
 * `src/server/env.ts` already refuses to boot on a missing/malformed
 * `DATABASE_URL` - that check is load-bearing and untouched here. Everything
 * below it is deliberately advisory: `AUTH_SECRET`, `AUTH_URL` and
 * `RESEND_API_KEY` are all optional at the schema level (see env.ts's
 * comments on each), because the whole point of Sprint 1-3's design was that
 * lint, typecheck and a database-less preview build must keep working with no
 * secrets configured at all. Throwing here would undo that.
 *
 * So this trades a hard failure for a loud, specific log line - called once,
 * at process start, from src/instrumentation.ts, so a misconfigured
 * deployment shows the problem in the boot log rather than three requests
 * later inside a confusing runtime error.
 */

const log = logger.child('auth:startup');

let checked = false;

export function checkAuthEnvironment(): void {
  if (checked) return;
  checked = true;

  if (!env.AUTH_SECRET) {
    log.warn(
      'AUTH_SECRET is not set - Auth.js will fall back to an ephemeral secret, which changes on every ' +
        'restart and invalidates every existing session cookie when it does. Generate one with `npx auth secret` ' +
        'and add it to .env.local (development) or the host environment (production).',
    );
  }

  if (!env.AUTH_URL) {
    if (isProduction()) {
      log.warn(
        'AUTH_URL is not set. trustHost is on, so Auth.js will infer the origin from request headers - correct ' +
          'behind a trusted proxy, but worth setting explicitly for magic-link callback URLs to be predictable.',
      );
    }
  }

  if (!isEmailConfigured()) {
    if (isProduction()) {
      log.error(
        'RESEND_API_KEY is not set in a production build. Magic-link emails will not be delivered to anyone - ' +
          'every sign-in attempt will silently fail from the visitor\'s side. Set RESEND_API_KEY and EMAIL_FROM.',
      );
    } else if (isDevelopment()) {
      log.info(
        'RESEND_API_KEY is not set - email delivery is disabled for this run. Magic links will be logged here ' +
          'instead of sent, and the login page will offer a copyable link in its development panel.',
      );
    }
  } else if (isProduction() && env.EMAIL_FROM.includes('onboarding@resend.dev')) {
    log.warn(
      'EMAIL_FROM is still the Resend sandbox address in production. Verify a real sending domain at ' +
        'resend.com/domains and set EMAIL_FROM to an address on it.',
    );
  }
}
