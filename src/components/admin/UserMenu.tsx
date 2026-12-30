'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ExternalLink, UserCircle } from 'lucide-react';
import type { Session } from 'next-auth';
import { ROLE_LABELS } from '@/lib/permissions';
import { SignOutButton } from './SignOutButton';
import { cn } from '@/lib/utils';

function initials(name?: string | null, email?: string | null) {
  if (name) {
    return name
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join('');
  }
  return email?.[0]?.toUpperCase() ?? '?';
}

/**
 * Compact account menu for the topbar — avatar only, since SidebarFooter now
 * carries the full identity block (name, role, profile shortcut, sign out).
 * This stays for the "profile avatar, always reachable" affordance premium
 * dashboards keep in the header even when the sidebar already has one.
 *
 * Closes on outside click, on Escape, and on navigation. Built on a plain
 * button and a positioned panel rather than a headless menu library — this is
 * one of two small menus in the admin shell (the other is SidebarFooter's),
 * and the accessible behaviour each needs is small enough to own outright
 * rather than share through an abstraction built for just two call sites.
 */
export function UserMenu({ session }: { session: Session }) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const user = session.user;

  useEffect(() => {
    if (!open) return;

    const onPointerDown = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && setOpen(false);

    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={`Account menu — signed in as ${user.name ?? user.email}`}
        className={cn(
          'grid size-9 shrink-0 place-items-center rounded-full border transition-colors duration-200',
          open ? 'border-accent/40 bg-accent/[0.12]' : 'border-line hover:border-line-2 hover:bg-white/[0.03]',
        )}
      >
        <span
          aria-hidden
          className="grid size-6 place-items-center rounded-full bg-accent/[0.16] text-[0.625rem] font-semibold text-accent"
        >
          {initials(user.name, user.email)}
        </span>
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 top-[calc(100%+0.5rem)] z-50 w-[15rem] overflow-hidden rounded-xl border border-line bg-ink-3 shadow-[0_20px_50px_-20px_rgba(0,0,0,0.9)]"
        >
          <div className="border-b border-line px-4 py-3.5">
            <p className="truncate text-[0.875rem] font-medium text-bone">{user.name ?? 'Account'}</p>
            <p className="mt-0.5 truncate text-[0.75rem] text-muted">{user.email}</p>
            <span className="mt-2.5 inline-block rounded-full border border-accent/25 bg-accent/[0.1] px-2 py-0.5 text-[0.625rem] font-medium uppercase tracking-[0.12em] text-accent">
              {ROLE_LABELS[user.role]}
            </span>
          </div>

          <div className="p-1.5">
            <Link
              href="/admin/profile"
              role="menuitem"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-[0.875rem] text-muted transition-colors hover:bg-white/[0.04] hover:text-bone"
            >
              <UserCircle aria-hidden className="size-4 shrink-0" />
              Your profile
            </Link>
            <Link
              href="/"
              role="menuitem"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-[0.875rem] text-muted transition-colors hover:bg-white/[0.04] hover:text-bone"
            >
              <ExternalLink aria-hidden className="size-4 shrink-0" />
              View public site
            </Link>
          </div>

          <div className="border-t border-line p-1.5">
            <SignOutButton />
          </div>
        </div>
      )}
    </div>
  );
}
