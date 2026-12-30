import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { requirePermission } from '@/server/auth/rbac';

export const metadata: Metadata = {
  title: 'Dashboard',
  robots: { index: false, follow: false },
};

export const dynamic = 'force-dynamic';

/**
 * Friendly alias for the orders dashboard.
 *
 * The real admin shell lives under /admin; this route exists because
 * /dashboard is the URL people try first. The permission check runs before the
 * redirect so an anonymous visitor is sent to login rather than briefly
 * touching the admin route.
 */
export default async function DashboardAliasPage() {
  await requirePermission('admin:access', '/dashboard');
  redirect('/admin/orders');
}
