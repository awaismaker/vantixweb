import { PHASE_PRODUCTION_BUILD } from 'next/constants';

/**
 * Runs once when a Next.js server instance boots - `next dev` and `next
 * start` alike. Not run for the Edge runtime, which is why the checks below
 * are dynamically imported behind a runtime guard: everything they touch
 * (Prisma-adjacent env, the email client) is Node-only.
 *
 * `assertEnv()` and `checkAuthEnvironment()` both already know how to be
 * silent when they should be - `SKIP_ENV_VALIDATION` still works, and
 * production/development get different messages for the same gap. This file
 * only decides *when* those checks run: at boot, once, rather than lazily on
 * whichever request happens to touch them first.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return;
  if (process.env.NEXT_PHASE === PHASE_PRODUCTION_BUILD) return;

  const { assertEnv } = await import('@/server/env');
  const { checkAuthEnvironment } = await import('@/server/auth/env-check');

  assertEnv();
  checkAuthEnvironment();
}
