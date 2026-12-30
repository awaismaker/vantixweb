import type { Metadata } from 'next';
import { CheckCircle2 } from 'lucide-react';
import { requireSession } from '@/server/auth/rbac';
import { db } from '@/server/db/client';
import { PERMISSIONS, ROLE_DESCRIPTIONS, ROLE_LABELS } from '@/lib/permissions';
import type { Role } from '@/generated/prisma/enums';
import { Panel, PanelHeader } from '@/components/admin/Panel';
import { SignOutButton } from '@/components/admin/SignOutButton';

function initials(name?: string | null, email?: string | null) {
  if (name) return name.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join('');
  return email?.[0]?.toUpperCase() ?? '?';
}

export const metadata: Metadata = { title: 'Profile' };

const dateFormat = new Intl.DateTimeFormat('en-GB', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'UTC',
});

/** Dates arrive from the compatibility client as Date objects; tolerate strings/null so a bad row never crashes the page. */
function formatDate(value: Date | string | null | undefined): string {
  if (!value) return '—';
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : dateFormat.format(date);
}

/**
 * The signed-in user's own account.
 *
 * Read-only in Sprint 2. Editing a profile, and managing other people's, is
 * user management — which only OWNER may do and which belongs to a later
 * sprint alongside the invite flow.
 *
 * Active sessions are listed because a database session strategy makes that
 * possible, and seeing "3 active sessions" is how someone notices a session
 * they do not recognise.
 */
export default async function ProfilePage() {
  const session = await requireSession('/admin/profile');

  const account = await db.user.findUnique({
    where: { id: session.user.id },
    select: {
      email: true,
      name: true,
      role: true,
      isActive: true,
      createdAt: true,
      lastLoginAt: true,
      emailVerified: true,
      _count: { select: { sessions: true } },
    },
  });

  if (!account) {
    // The session references a user that no longer exists. requireSession
    // cannot catch this: it trusts the session row, which cascades on delete
    // but may be read in the same request as the deletion.
    return (
      <Panel className="mx-auto max-w-2xl p-8 text-center">
        <p className="text-[0.9375rem] text-muted">This account no longer exists.</p>
        <div className="mx-auto mt-6 max-w-[12rem]">
          <SignOutButton />
        </div>
      </Panel>
    );
  }

  const role = (account.role in PERMISSIONS ? account.role : 'EDITOR') as Role;
  const capabilities = PERMISSIONS[role] ?? [];
  const storedSessions = Number(account._count?.sessions ?? 0);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-center gap-4">
        <span className="grid size-14 shrink-0 place-items-center rounded-2xl border border-accent/25 bg-accent/[0.12] font-display text-[1.125rem] font-semibold text-accent">
          {initials(account.name, account.email)}
        </span>
        <div>
          <h2 className="font-display text-[1.75rem] font-semibold tracking-[-0.035em] text-sheen">
            {account.name ?? 'Profile'}
          </h2>
          <p className="mt-1 text-[0.9375rem] text-muted">{account.email}</p>
        </div>
      </div>

      <Panel>
        <PanelHeader title="Account" description="Managed by an owner. Contact one to change your role." />
        <dl className="divide-y divide-line">
          {[
            ['Name', account.name ?? 'Not set'],
            ['Email', account.email],
            ['Role', `${ROLE_LABELS[role] ?? role} — ${ROLE_DESCRIPTIONS[role] ?? ''}`],
            ['Status', account.isActive ? 'Active' : 'Disabled'],
            ['Email verified', account.emailVerified ? formatDate(account.emailVerified) : 'Not verified'],
            ['Member since', formatDate(account.createdAt)],
            ['Last sign-in', account.lastLoginAt ? formatDate(account.lastLoginAt) : 'This is your first'],
            ['Active sessions', storedSessions > 0 ? String(storedSessions) : 'Stateless session (JWT)'],
          ].map(([label, value]) => (
            <div key={label} className="grid gap-1 px-6 py-4 sm:grid-cols-[12rem_1fr] sm:gap-6">
              <dt className="text-[0.8125rem] text-muted-2">{label}</dt>
              <dd className="text-[0.9375rem] text-bone/90">{value}</dd>
            </div>
          ))}
        </dl>
      </Panel>

      <Panel>
        <PanelHeader title="What you can do" description="Capabilities granted by your role." />
        <ul className="grid gap-px bg-line sm:grid-cols-2">
          {capabilities.map((permission: string) => (
            <li key={permission} className="flex items-center gap-2.5 bg-ink-2/80 px-6 py-3.5 transition-colors hover:bg-ink-2">
              <CheckCircle2 aria-hidden className="size-3.5 shrink-0 text-emerald-400" />
              <code className="truncate font-mono text-[0.8125rem] text-bone/90">{permission}</code>
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}
