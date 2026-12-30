import { NextResponse, type NextRequest } from 'next/server';

/**
 * Edge middleware: a fast gate, not the authorisation boundary.
 *
 * What it does
 *   Checks whether a session cookie is present on /admin routes and, if not,
 *   redirects to /login with a callbackUrl. This makes the common case fast -
 *   an anonymous visitor never reaches the server components at all - and
 *   keeps the redirect out of the page render.
 *
 * What it explicitly does NOT do
 *   Validate the session. It cannot: sessions are rows in Postgres, and Edge
 *   middleware has no database access. The cookie's presence is not proof that
 *   it maps to a live, active session, and it is trivially forgeable.
 *
 *   Every /admin page therefore calls requireSession() or requirePermission()
 *   from src/server/auth/rbac.ts, which reads the real session server-side.
 *   That is the boundary. Middleware failing open would be an inconvenience;
 *   middleware being treated as the boundary would be a vulnerability.
 */

const SESSION_COOKIES = ['__Secure-authjs.session-token', 'authjs.session-token'];

export function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  const hasSessionCookie = SESSION_COOKIES.some((name) => request.cookies.has(name));

  // Unauthenticated visitors to the admin area: bounce to login, remembering
  // where they were headed so sign-in can return them there.
  if (pathname.startsWith('/admin') && !hasSessionCookie) {
    const login = new URL('/login', request.nextUrl.origin);
    login.searchParams.set('callbackUrl', `${pathname}${search}`);
    return NextResponse.redirect(login);
  }

  // Someone already carrying a session has no use for the login page.
  if (pathname === '/login' && hasSessionCookie) {
    return NextResponse.redirect(new URL('/admin', request.nextUrl.origin));
  }

  return NextResponse.next();
}

export const config = {
  /**
   * Scoped tightly on purpose. Running middleware across the marketing site
   * would add an Edge invocation to every statically served page for no
   * benefit, and those pages are the ones whose performance is being sold.
   */
  matcher: ['/admin/:path*', '/login'],
};
