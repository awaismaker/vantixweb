import type { Metadata } from 'next';
import { ShieldCheck } from 'lucide-react';
import { site } from '@/lib/site';
import { Eyebrow } from '@/components/ui/SectionHeader';
import { LoginForm } from '@/components/auth/LoginForm';

export const metadata: Metadata = {
  title: 'Sign in',
  description: `Sign in to the ${site.name} admin area.`,
  // A login page has no business in search results, and indexing it invites
  // credential-stuffing traffic.
  robots: { index: false, follow: false },
};

/**
 * Auth.js reports failures by redirecting back here with ?error=CODE.
 * Mapped to plain language - "Configuration" tells a visitor nothing, and the
 * underlying detail belongs in the server log, not on screen.
 */
const ERROR_MESSAGES: Record<string, string> = {
  AccessDenied: 'That account does not have access to this area.',
  Verification: 'That sign-in link has expired or was already used. Request a new one below.',
  Configuration: 'Sign-in is temporarily unavailable. Please try again shortly.',
  EmailSignInError: 'We could not send the sign-in email. Please try again.',
  // Thrown when the signIn callback fails while a link is being *clicked*
  // (the callback route), as opposed to while one is being requested - a
  // database hiccup between issuing the link and using it lands here.
  CallbackRouteError: 'Something went wrong completing your sign-in. Request a new link and try again.',
  SessionRequired: 'Please sign in to continue.',
  Default: 'Something went wrong signing you in. Please try again.',
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; callbackUrl?: string }>;
}) {
  const params = await searchParams;

  const initialError = params.error
    ? (ERROR_MESSAGES[params.error] ?? ERROR_MESSAGES.Default)
    : undefined;

  // Only same-origin relative paths are accepted, so ?callbackUrl= cannot be
  // used to bounce a freshly authenticated user to an external site.
  const callbackUrl =
    params.callbackUrl?.startsWith('/') && !params.callbackUrl.startsWith('//')
      ? params.callbackUrl
      : undefined;

  return (
    <div className="w-full max-w-[26rem]">
      <div className="edge-light relative overflow-hidden rounded-[1.75rem] border border-line bg-[linear-gradient(158deg,rgba(255,255,255,0.06),rgba(255,255,255,0.018)_45%,rgba(255,255,255,0.006))] p-8 shadow-card backdrop-blur-xl sm:p-10">
        <div className="mb-8">
          <Eyebrow>Admin access</Eyebrow>
          <h1 className="mt-5 font-display text-[1.875rem] font-semibold leading-[1.1] tracking-[-0.04em] text-sheen">
            Sign in to {site.wordmark}
          </h1>
          <p className="mt-3 text-[0.9375rem] leading-relaxed text-muted">
            Enter the email address associated with your account.
          </p>
        </div>

        <LoginForm callbackUrl={callbackUrl} initialError={initialError} />
      </div>

      <div className="mt-6 flex items-start gap-3 rounded-2xl border border-line bg-white/[0.02] px-5 py-4">
        <ShieldCheck aria-hidden className="mt-0.5 size-4 shrink-0 text-accent" />
        <p className="text-[0.8125rem] leading-relaxed text-muted">
          Access is granted by invitation only. There is no public registration —
          if you need an account, ask an owner to add you.
        </p>
      </div>
    </div>
  );
}
