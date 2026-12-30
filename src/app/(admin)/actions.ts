'use server';

import { signOut } from '@/auth';

/**
 * Sign out and return to the public site.
 *
 * With the database session strategy this deletes the session row, so the
 * session is dead everywhere rather than only in the browser that clicked. Any
 * other tab or device carrying the same token is signed out on its next
 * request.
 */
export async function signOutAction() {
  await signOut({ redirectTo: '/' });
}
