import type { Metadata } from 'next';
import { ButtonLink } from '@/components/ui/Button';
import { StatusScreen } from '@/components/layout/StatusScreen';
import { getSession } from '@/server/auth/rbac';
import { ROLE_LABELS } from '@/lib/permissions';
import { site } from '@/lib/site';

export const metadata: Metadata = {
  title: 'Access denied',
  robots: { index: false, follow: false },
};

/**
 * 403 — authenticated, but not permitted.
 *
 * Distinct from 401: signing in again changes nothing, so the only useful
 * action is asking an owner for the capability. The required permission is
 * echoed back because it makes that request specific — "I need settings:manage"
 * rather than "the page won't load".
 *
 * Safe to disclose: naming a capability the user already failed to exercise
 * reveals nothing they could not infer from the navigation.
 */
export default async function ForbiddenPage({
  searchParams,
}: {
  searchParams: Promise<{ required?: string }>;
}) {
  const { required } = await searchParams;
  const session = await getSession();
  const role = session?.user?.role;

  return (
    <StatusScreen
      code="403"
      eyebrow="Access denied"
      title="Your account cannot open that page."
      description={
        role
          ? `You are signed in as ${session?.user?.email} with the ${ROLE_LABELS[role]} role, which does not include this area. An owner can change your access.`
          : 'Your account does not have permission to view that page.'
      }
      detail={required ? `requires: ${required}` : undefined}
      actions={
        <>
          <ButtonLink href="/admin" size="lg" withArrow>
            Back to dashboard
          </ButtonLink>
          <ButtonLink href="/" size="lg" variant="secondary">
            Public site
          </ButtonLink>
          <ButtonLink
            href={`mailto:${site.email}?subject=${encodeURIComponent('Admin access request')}`}
            size="lg"
            variant="ghost"
          >
            Request access
          </ButtonLink>
        </>
      }
    />
  );
}
