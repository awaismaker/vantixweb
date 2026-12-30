'use client';

import { useEffect, useRef, useState } from 'react';
import { signIn } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { AlertCircle, ArrowRight, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

export function LoginForm({
  callbackUrl,
  initialError,
}: {
  callbackUrl?: string;
  initialError?: string;
}) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(initialError || '');
  const [isPending, setIsPending] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsPending(true);
    setError('');

    // Updated redirect route to /admin instead of /dashboard
    const targetUrl = callbackUrl || '/admin';

    const res = await signIn('credentials', {
      email,
      password,
      redirect: false,
      callbackUrl: targetUrl,
    });

    if (res?.error) {
      setError('Invalid email or password.');
      setIsPending(false);
    } else {
      router.push(targetUrl);
      router.refresh();
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5" noValidate>
      <div className="flex flex-col gap-2">
        <label htmlFor="email" className="text-[0.8125rem] font-medium text-bone">
          Work email
        </label>
        <div className="relative">
          <input
            ref={inputRef}
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            disabled={isPending}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="owner@vantagestudio.com"
            className={cn(
              'w-full rounded-xl border bg-white/[0.025] px-4 py-3.5 text-[0.9375rem] text-bone',
              'placeholder:text-muted-2 transition-[border-color,background-color,box-shadow] duration-300',
              'focus:bg-white/[0.045] focus:outline-none disabled:opacity-60',
              error
                ? 'border-accent/60 focus:border-accent'
                : 'border-line hover:border-line-2 focus:border-accent/60'
            )}
          />
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="password" className="text-[0.8125rem] font-medium text-bone">
          Password
        </label>
        <div className="relative">
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            disabled={isPending}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            className={cn(
              'w-full rounded-xl border bg-white/[0.025] px-4 py-3.5 text-[0.9375rem] text-bone',
              'placeholder:text-muted-2 transition-[border-color,background-color,box-shadow] duration-300',
              'focus:bg-white/[0.045] focus:outline-none disabled:opacity-60',
              error
                ? 'border-accent/60 focus:border-accent'
                : 'border-line hover:border-line-2 focus:border-accent/60'
            )}
          />
        </div>
      </div>

      {error && (
        <p
          id="login-error"
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-accent/25 bg-accent/[0.07] px-4 py-3 text-[0.875rem] leading-relaxed text-bone/90"
        >
          <AlertCircle aria-hidden className="mt-0.5 size-4 shrink-0 text-accent" />
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={isPending}
        className={cn(
          'group/btn relative inline-flex h-[3.25rem] w-full items-center justify-center gap-2 overflow-hidden rounded-full',
          'bg-[linear-gradient(180deg,#FF9764_0%,#FE7743_46%,#EE6531_100%)] text-ink',
          'text-[0.9375rem] font-medium tracking-[-0.01em] shadow-btn',
          'transition-[transform,box-shadow,opacity] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]',
          'hover:-translate-y-px hover:shadow-btn-hover active:scale-[0.985]',
          'disabled:pointer-events-none disabled:opacity-70'
        )}
      >
        {isPending ? (
          <>
            <Loader2 aria-hidden className="size-4 animate-spin" />
            Signing in…
          </>
        ) : (
          <>
            Sign In
            <ArrowRight
              aria-hidden
              className="size-4 transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/btn:translate-x-0.5"
            />
          </>
        )}
      </button>

      <p className="pt-1 text-center text-[0.8125rem] leading-relaxed text-muted-2">
        Enter your account email and password to log in.
      </p>
    </form>
  );
}