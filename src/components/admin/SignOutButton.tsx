'use client';

import { useTransition } from 'react';
import { LogOut, Loader2 } from 'lucide-react';
import { signOutAction } from '@/app/(admin)/actions';
import { cn } from '@/lib/utils';

/**
 * Sign out.
 *
 * A form posting to a server action rather than a client-side fetch: the
 * action deletes the session row server-side, so the session is genuinely
 * revoked rather than merely forgotten by this browser. Auth.js's built-in
 * CSRF protection covers the POST.
 */
export function SignOutButton({ className, compact = false }: { className?: string; compact?: boolean }) {
  const [isPending, startTransition] = useTransition();

  return (
    <form action={() => startTransition(() => void signOutAction())}>
      <button
        type="submit"
        disabled={isPending}
        className={cn(
          'group/out inline-flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[0.875rem]',
          'text-muted transition-colors duration-300 hover:bg-white/[0.04] hover:text-bone',
          'disabled:pointer-events-none disabled:opacity-60',
          className,
        )}
      >
        {isPending ? (
          <Loader2 aria-hidden className="size-4 shrink-0 animate-spin" />
        ) : (
          <LogOut aria-hidden className="size-4 shrink-0" />
        )}
        {!compact && (isPending ? 'Signing out…' : 'Sign out')}
      </button>
    </form>
  );
}
