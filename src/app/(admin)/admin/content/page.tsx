import type { Metadata } from 'next';
import { requireSession } from '@/server/auth/rbac';
import { can } from '@/lib/permissions';
import { AdminAccessDenied } from '@/components/admin/AccessDenied';
import { Panel, PanelHeader, ComingSoon } from '@/components/admin/Panel';

export const metadata: Metadata = { title: 'Content' };

export default async function ContentPage() {
  const session = await requireSession('/admin/content');

  if (!can(session, 'content:read')) {
    return <AdminAccessDenied session={session} required="content:read" />;
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h2 className="font-display text-[1.75rem] font-semibold tracking-[-0.035em] text-sheen">Content</h2>
        <p className="mt-2 text-[0.9375rem] text-muted">
          Case studies, insights and page copy. Available in a later release.
        </p>
      </div>

      <Panel>
        <PanelHeader title="Content studio" description="Draft portfolio stories, journal posts and service pages without a deploy." />
        <ComingSoon
          label="Coming soon"
          note="The content workspace belongs to a later sprint. Until then, portfolio projects and insights live in src/data and ship with the site build."
        />
      </Panel>
    </div>
  );
}
