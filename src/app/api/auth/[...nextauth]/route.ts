import { handlers } from '@/auth';

/**
 * Auth.js endpoints: /api/auth/signin, /callback, /signout, /session, /csrf.
 *
 * Node runtime is required (not Edge) because the Prisma adapter runs here to
 * read and write session rows.
 */
export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export const { GET, POST } = handlers;
