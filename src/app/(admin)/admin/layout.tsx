import type { Metadata } from 'next';
import { requirePermission } from '@/server/auth/rbac';
import { AdminShell } from '@/components/admin/AdminShell';
import { db } from '@/server/db/client';

export const metadata: Metadata = {
  title: { default: 'Admin', template: '%s — Vantage Admin' },
  robots: { index: false, follow: false },
};

/**
 * Admin shell and the authorisation gate for everything beneath it.
 *
 * `requirePermission('admin:access')` runs on the server for every request to
 * any /admin route. This — not middleware — is the boundary: middleware only
 * saw a cookie, while this resolves the real session row, confirms the account
 * is still active, and checks the role.
 *
 * Nested pages still call their own requirePermission for the capability they
 * need. Layouts and pages render in parallel in the App Router, so a child
 * must never assume its parent layout's check has already completed.
 *
 * force-dynamic because the output depends on who is asking; a cached admin
 * shell would be a cross-user data leak.
 */
export const dynamic = 'force-dynamic';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await requirePermission('admin:access', '/admin');

  // One cheap, indexed count query (leads_isRead_deletedAt_idx) on every admin
  // request — the layout is already force-dynamic and per-user, so this adds
  // negligible cost for the unread badge every page in the shell shows.
  const unreadCount = await db.lead.count({ where: { isRead: false, deletedAt: null, status: { notIn: ['SPAM', 'ARCHIVED'] } } });

  return (
    <AdminShell session={session} unreadCount={unreadCount}>
      {children}
    </AdminShell>
  );
}
