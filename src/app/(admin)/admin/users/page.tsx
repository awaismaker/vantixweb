import type { Metadata } from 'next';
import { requireSession } from '@/server/auth/rbac';
import { can } from '@/lib/permissions';
import { AdminAccessDenied } from '@/components/admin/AccessDenied';
import { Panel, PanelHeader, ComingSoon } from '@/components/admin/Panel';

export const metadata: Metadata = { title: 'Users' };

export default async function UsersPage() {
  const session = await requireSession('/admin/users');

  if (!can(session, 'users:manage')) {
    return (
      <AdminAccessDenied
        session={session}
        required="users:manage"
        title="Team management is owner-only."
        description="Only an owner can invite team members or change their roles. Ask an owner if you need additional access."
      />
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h2 className="font-display text-[1.75rem] font-semibold tracking-[-0.035em] text-sheen">Users</h2>
        <p className="mt-2 text-[0.9375rem] text-muted">
          Team accounts and role assignments. Owner only.
        </p>
      </div>

      <Panel>
        <PanelHeader title="Team members" description="Invite teammates and choose whether they are an owner, administrator or editor." />
        <ComingSoon
          label="Coming soon"
          note="User management ships alongside the invite flow in a later sprint. Until then, accounts are provisioned directly in the users table."
        />
      </Panel>
    </div>
  );
}
