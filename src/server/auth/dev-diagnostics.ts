import 'server-only';
import { AsyncLocalStorage } from 'node:async_hooks';
import { isDevelopment } from '@/server/env';

/**
 * Development-only visibility into a single magic-link request.
 *
 * Production sends a deliberately opaque response for every address, known or
 * not (see login/actions.ts) - that anti-enumeration behaviour is the point,
 * not a gap. But it means a developer with no email provider configured has
 * no way to tell "the link was generated, go copy it from the log" apart from
 * "nothing happened, check your setup" without reading source.
 *
 * This module exists to answer that, and only that, question - never in
 * production, and never for anything other than the one request that
 * generated it. Two independent guards enforce this:
 *
 *   1. `isDevelopment()` gates every write. A production deployment - even a
 *      misconfigured one with NODE_ENV wrong - still doesn't get an active
 *      AsyncLocalStorage frame unless `run()` was called, and `run()` is only
 *      ever invoked from `withDevAuthCapture` below, which checks first.
 *   2. AsyncLocalStorage scopes the data to the call stack of one `signIn()`
 *      invocation. There is no shared/global mutable state a concurrent
 *      request could read or race with.
 *
 * Nothing here is a substitute for the real authorisation boundary in
 * src/server/auth/rbac.ts - it carries no session, no permission, nothing
 * that grants access. It is a diagnostic readout of a flow that, in
 * production, already ran to completion by the time anyone could see it.
 */

export type DevAuthDiagnostics = {
  /** Ordered, human-readable checkpoints. Never contains a token, hash or secret. */
  steps: string[];
  emailConfigured: boolean;
  /** Set once sendVerificationRequest has run. */
  delivered?: boolean;
  /** The single-use sign-in URL. Development only - see module comment. */
  loginUrl?: string;
};

const storage = new AsyncLocalStorage<DevAuthDiagnostics>();

/**
 * Run `fn` with a fresh diagnostics frame active for its entire call stack.
 *
 * Outside development this is a plain passthrough - no frame is created, so
 * `recordAuthStep`/`recordLoginUrl` become no-ops for the whole call, and
 * `diagnostics` in the return value is always `null`.
 */
export async function withDevAuthCapture<T>(
  fn: () => Promise<T>,
): Promise<{ value?: T; error?: unknown; diagnostics: DevAuthDiagnostics | null }> {
  if (!isDevelopment()) {
    try {
      return { value: await fn(), diagnostics: null };
    } catch (error) {
      return { error, diagnostics: null };
    }
  }

  const frame: DevAuthDiagnostics = { steps: [], emailConfigured: false };
  try {
    const value = await storage.run(frame, fn);
    return { value, diagnostics: frame };
  } catch (error) {
    return { error, diagnostics: frame };
  }
}

/** Append a checkpoint. Silently does nothing outside an active dev capture frame. */
export function recordAuthStep(step: string): void {
  if (!isDevelopment()) return;
  storage.getStore()?.steps.push(step);
}

/** Record the outcome of an attempted send. Development only. */
export function recordEmailOutcome(input: { emailConfigured: boolean; delivered?: boolean; loginUrl?: string }): void {
  if (!isDevelopment()) return;
  const frame = storage.getStore();
  if (!frame) return;
  frame.emailConfigured = input.emailConfigured;
  if (input.delivered !== undefined) frame.delivered = input.delivered;
  if (input.loginUrl !== undefined) frame.loginUrl = input.loginUrl;
}
