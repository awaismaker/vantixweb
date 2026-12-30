import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { can } from '@/lib/permissions';
import { requirePermission } from '@/server/auth/rbac';
import { OrdersManager } from '@/components/admin/orders/OrdersManager';

export const metadata: Metadata = { title: 'Project orders' };
export const dynamic = 'force-dynamic';

export default async function AdminOrdersPage() {
  const session = await requirePermission('leads:read', '/admin/orders');

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="font-display text-[1.75rem] font-semibold tracking-[-0.035em] text-sheen">Project orders</h2>
          <p className="mt-2 max-w-2xl text-[0.9375rem] leading-relaxed text-muted">
            Every brief submitted from the start-project intake. Update status, keep internal notes, and contact the
            client without leaving this page.
          </p>
        </div>
        <Link
          href="/start-project"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-line bg-white/[0.025] px-3.5 text-[0.8125rem] text-muted transition-colors hover:border-line-2 hover:text-bone"
        >
          Open intake form
          <ArrowUpRight aria-hidden className="size-3.5" />
        </Link>
      </div>

      <OrdersManager canDelete={can(session, 'leads:delete')} />
    </div>
  );
}
