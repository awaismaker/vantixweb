'use client';

import { useEffect } from 'react';
import { AlertTriangle } from 'lucide-react';
import { Button } from '@/components/admin/ui/Button';

/**
 * Error boundary for /admin/leads and everything under it.
 *
 * Next requires this to be a Client Component. The message shown is always
 * generic — `error.message` from a thrown server error is not trusted here,
 * since a bug elsewhere could throw something that was never meant to reach
 * a screen; the real detail goes to the server log via AppError's own
 * handling before this ever renders.
 */
export default function LeadsError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error('[admin/leads] render error', error.digest ?? error.message);
  }, [error]);

  return (
    <div className="mx-auto flex max-w-lg flex-col items-center gap-4 py-24 text-center">
      <span className="grid size-12 place-items-center rounded-2xl border border-accent/25 bg-accent/[0.1]">
        <AlertTriangle aria-hidden className="size-5 text-accent" />
      </span>
      <h2 className="font-display text-[1.25rem] font-semibold text-bone">Something went wrong loading leads.</h2>
      <p className="text-[0.9375rem] leading-relaxed text-muted">
        This has been logged. Try again, or refresh the page if it persists.
      </p>
      <Button variant="primary" onClick={reset}>
        Try again
      </Button>
    </div>
  );
}
