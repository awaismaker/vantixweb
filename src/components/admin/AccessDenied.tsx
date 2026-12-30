import Link from 'next/link';
import { ShieldAlert } from 'lucide-react';
import type { Session } from 'next-auth';
import { Panel } from './Panel';
import { ROLE_LABELS, type Permission } from '@/lib/permissions';

/**
 * Inline 403 state for admin pages whose capability the signed-in role lacks.
 *
 * Rendered inside the admin shell instead of redirecting mid-stream, so the
 * person keeps their navigation and immediately sees which capability is
 * missing and who can grant it.
 */
export function AdminAccessDenied({
  session,
  required,
  title = 'You do not have access to this page.',
  description,
}: {
  session: Session;
  required: Permission;
  title?: string;
  description?: string;
}) {
  const role = session.user?.role;
  const roleLabel = role ? ROLE_LABELS[role] ?? role : 'member';

  return (
    <div className="mx-auto max-w-2xl py-6">
      <Panel className="p-8 text-center">
        <span className="mx-auto grid size-12 place-items-center rounded-2xl border border-accent/25 bg-accent/[0.1]">
          <ShieldAlert aria-hidden className="size-5 text-accent" />
        </span>
        <h2 className="mt-5 font-display text-[1.5rem] font-semibold tracking-[-0.03em] text-sheen">{title}</h2>
        <p className="mx-auto mt-2 max-w-md text-[0.9375rem] leading-relaxed text-muted">
          {description ??
            'Your account does not include the capability required for this area. An owner can change your access.'}
        </p>
        <p className="mt-3 text-[0.8125rem] text-muted-2">
          Signed in as <span className="text-bone/90">{session.user?.email ?? 'your account'}</span> · {roleLabel}
        </p>
        <p className="mt-4 inline-flex rounded-full border border-line bg-white/[0.025] px-3 py-1 font-mono text-[0.75rem] text-muted-2">
          requires: {required}
        </p>
        <div className="mt-6">
          <Link
            href="/admin"
            className="inline-flex h-10 items-center justify-center rounded-lg bg-accent px-4 text-[0.875rem] font-medium text-ink transition-colors hover:bg-accent/90"
          >
            Back to dashboard
          </Link>
        </div>
      </Panel>
    </div>
  );
}
