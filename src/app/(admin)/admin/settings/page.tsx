import type { Metadata } from 'next';
import { requireSession } from '@/server/auth/rbac';
import { can } from '@/lib/permissions';
import { AdminAccessDenied } from '@/components/admin/AccessDenied';
import { Panel, PanelHeader, ComingSoon } from '@/components/admin/Panel';

export const metadata: Metadata = { title: 'Settings' };

/**
 * Settings placeholder.
 *
 * Guarded by `settings:manage`, which only OWNER holds — an ADMIN or EDITOR
 * reaching this URL directly gets a clear access-denied panel rather than a
 * crash or an empty page. The guard is real now even though the content is
 * not, which means the permission is proven before anything sensitive is put
 * behind it.
 */
export default async function SettingsPage() {
  const session = await requireSession('/admin/settings');

  if (!can(session, 'settings:manage')) {
    return (
      <AdminAccessDenied
        session={session}
        required="settings:manage"
        title="Settings are owner-only."
        description="Site configuration and integrations can only be changed by an owner."
      />
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h2 className="font-display text-[1.75rem] font-semibold tracking-[-0.035em] text-sheen">Settings</h2>
        <p className="mt-2 text-[0.9375rem] text-muted">
          Site configuration and integrations. Owner only.
        </p>
      </div>

      <Panel>
        <PanelHeader title="Site configuration" description="Brand details, contact routing, integrations." />
        <ComingSoon
          label="Later sprint"
          note="Settings are stored in the database from Sprint 4. Until then, site details live in src/lib/site.ts and are changed by deploying."
        />
      </Panel>

      <Panel>
        <PanelHeader title="Team" description="Invite users and assign roles." />
        <ComingSoon
          label="Later sprint"
          note="User management is built alongside the invite flow. To add someone before then, add a row to the users table — the README documents the exact command."
        />
      </Panel>
    </div>
  );
}
