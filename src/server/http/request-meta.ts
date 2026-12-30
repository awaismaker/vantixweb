import 'server-only';
import { headers } from 'next/headers';
import { env } from '@/server/env';
import { logger } from '@/server/logger';

/**
 * Request metadata extraction, shared by every public form action so IP
 * parsing and origin checks are not reimplemented per form.
 *
 * Origin validation here is defence in depth, not the primary defence. Next.js
 * Server Actions already reject a cross-origin POST at the framework level by
 * comparing the request's `Origin` header against the deployment's own
 * origin — that check runs before this code executes at all. This function
 * additionally logs a mismatch (useful signal even when the framework has
 * already blocked the request) and gives a second, explicit check for the one
 * legacy path that is a plain Route Handler rather than a Server Action
 * (`/api/contact`), which gets no automatic protection of that kind.
 */

const log = logger.child('request');

export type RequestMeta = {
  ip: string | null;
  userAgent: string | null;
  originIsTrusted: boolean;
};

function firstForwardedIp(value: string | null): string | null {
  // x-forwarded-for is a comma-separated list, client first, each proxy
  // appending its own hop after it.
  return value?.split(',')[0]?.trim() || null;
}

export async function getRequestMeta(): Promise<RequestMeta> {
  const list = await headers();

  const ip = firstForwardedIp(list.get('x-forwarded-for')) ?? list.get('x-real-ip') ?? null;
  const userAgent = list.get('user-agent');

  const origin = list.get('origin');
  const configuredSite = env.NEXT_PUBLIC_SITE_URL;
  let originIsTrusted = true;

  if (origin && configuredSite) {
    try {
      originIsTrusted = new URL(origin).origin === new URL(configuredSite).origin;
    } catch {
      originIsTrusted = false;
    }
    if (!originIsTrusted) {
      log.warn('request origin did not match the configured site origin', { origin });
    }
  }

  return { ip, userAgent, originIsTrusted };
}
