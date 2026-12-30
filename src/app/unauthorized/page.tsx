import type { Metadata } from 'next';
import { ButtonLink } from '@/components/ui/Button';
import { StatusScreen } from '@/components/layout/StatusScreen';
import { site } from '@/lib/site';

export const metadata: Metadata = {
  title: 'Sign in required',
  robots: { index: false, follow: false },
};

/**
 * 401 — authentication missing, expired, or revoked.
 *
 * Distinct from 403: this says "we do not know who you are", which the visitor
 * can fix by signing in. Reached when a session exists but the account has been
 * deactivated, where bouncing to /login would loop forever because signing in
 * again would not help.
 */
const REASONS: Record<string, string> = {
  disabled:
    'This account has been deactivated. Its sign-in link still works, but access has been withdrawn — an owner can restore it.',
  expired: 'Your session has expired. Sessions last 30 days, or less if unused.',
  revoked: 'This session was signed out elsewhere.',
};

export default async function UnauthorizedPage({
  searchParams,
}: {
  searchParams: Promise<{ reason?: string }>;
}) {
  const { reason } = await searchParams;
  const description =
    (reason && REASONS[reason]) ??
    'You need to be signed in to view that page. Your session may have expired.';

  return (
    <StatusScreen
      code="401"
      eyebrow="Not signed in"
      title="You need to sign in to continue."
      description={description}
      detail={reason ? `reason: ${reason}` : undefined}
      actions={
        <>
          <ButtonLink href="/login" size="lg" withArrow>
            Go to sign in
          </ButtonLink>
          <ButtonLink href="/" size="lg" variant="secondary">
            Back to site
          </ButtonLink>
          <ButtonLink href={`mailto:${site.email}`} size="lg" variant="ghost">
            Contact an owner
          </ButtonLink>
        </>
      }
    />
  );
}
