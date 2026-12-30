import type { Metadata } from 'next';
import Link from 'next/link';
import { MailCheck } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Check your email',
  robots: { index: false, follow: false },
};

/**
 * Auth.js `verifyRequest` page.
 *
 * Reached when the sign-in flow completes without JavaScript, where the server
 * action cannot swap the form for its success state. Same message, so the two
 * paths are indistinguishable to the user.
 */
export default function CheckEmailPage() {
  return (
    <div className="w-full max-w-[26rem]">
      <div className="edge-light rounded-[1.75rem] border border-line bg-[linear-gradient(158deg,rgba(255,255,255,0.06),rgba(255,255,255,0.018)_45%,rgba(255,255,255,0.006))] p-8 text-center shadow-card backdrop-blur-xl sm:p-10">
        <span className="mx-auto grid size-14 place-items-center rounded-2xl border border-accent/25 bg-accent/[0.1]">
          <MailCheck aria-hidden className="size-6 text-accent" />
        </span>
        <h1 className="mt-6 font-display text-[1.5rem] font-semibold tracking-[-0.03em] text-bone">
          Check your inbox
        </h1>
        <p className="mt-3 text-[0.9375rem] leading-relaxed text-muted">
          If that address has access, a sign-in link is on its way. It expires in 15 minutes and can
          only be used once.
        </p>
        <Link
          href="/login"
          className="mt-8 inline-block border-t border-line pt-6 text-[0.8125rem] text-muted underline decoration-line-2 underline-offset-4 transition-colors hover:text-accent hover:decoration-accent"
        >
          Back to sign in
        </Link>
      </div>
    </div>
  );
}
