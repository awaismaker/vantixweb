'use client';

import { useEffect } from 'react';
import { AlertTriangle } from 'lucide-react';
import { Button } from '@/components/admin/ui/Button';

/**
 * Error boundary for the whole admin area. A failed render stays inside the
 * shell as a calm, themed panel instead of surfacing a Next.js error overlay.
 */
export default function AdminError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error('[admin] render error', error.digest ?? error.message);
  }, [error]);

  return (
    <div className="mx-auto flex max-w-lg flex-col items-center gap-4 py-24 text-center">
      <span className="grid size-12 place-items-center rounded-2xl border border-accent/25 bg-accent/[0.1]">
        <AlertTriangle aria-hidden className="size-5 text-accent" />
      </span>
      <h2 className="font-display text-[1.25rem] font-semibold text-bone">Something went wrong loading this page.</h2>
      <p className="text-[0.9375rem] leading-relaxed text-muted">
        This has been logged. Try again, or head back to the dashboard if it persists.
      </p>
      <Button variant="primary" onClick={reset}>
        Try again
      </Button>
    </div>
  );
}
