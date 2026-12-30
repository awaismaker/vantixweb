import 'server-only';
import { redirect } from 'next/navigation';
import type { Session } from 'next-auth';
import { auth } from '@/auth';
import type { Role } from '@/generated/prisma/enums';
import { can, hasRole, type Permission } from '@/lib/permissions';

/**
 * Authorisation enforcement.
 *
 * The permission *model* lives in src/lib/permissions.ts so the sidebar can
 * read it too. This module is the part that must never run in a browser: it
 * resolves the real session and stops the request.
 *
 * Middleware only checks whether a session cookie exists, which is a routing
 * convenience — a cookie can be forged, and Edge middleware cannot reach the
 * database to verify one. These helpers are the actual boundary, and every
 * protected page and server action must call one rather than assuming
 * middleware ran.
 */

/** Current session, or null. Never throws, never redirects. */
export async function getSession(): Promise<Session | null> {
  return auth();
}

/**
 * Require a signed-in, active user.
 *
 * Redirects rather than returning null, so a call site cannot forget to handle
 * the unauthenticated case: this either returns a real session or never
 * returns at all.
 */
export async function requireSession(returnTo?: string): Promise<Session> {
  const session = await auth();

  if (!session?.user) {
    redirect(returnTo ? `/login?callbackUrl=${encodeURIComponent(returnTo)}` : '/login');
  }

  // Deactivated between sign-in and now. The session row is still valid, but
  // the account must not work. Sent to /unauthorized rather than /login,
  // because signing in again would not help and would loop.
  if (!session.user.isActive) {
    redirect('/unauthorized?reason=disabled');
  }

  return session;
}

/** Require a capability. An authenticated but unauthorised user gets 403. */
export async function requirePermission(permission: Permission, returnTo?: string): Promise<Session> {
  const session = await requireSession(returnTo);
  if (!can(session, permission)) {
    redirect(`/forbidden?required=${encodeURIComponent(permission)}`);
  }
  return session;
}

/** Require one of a set of roles. Prefer requirePermission where a capability fits. */
export async function requireRole(...roles: Role[]): Promise<Session> {
  const session = await requireSession();
  if (!hasRole(session, ...roles)) {
    redirect(`/forbidden?required=${encodeURIComponent(roles.join(' or '))}`);
  }
  return session;
}

export { can, hasRole } from '@/lib/permissions';
export type { Permission } from '@/lib/permissions';
