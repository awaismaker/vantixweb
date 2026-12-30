'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ChevronsUpDown, ExternalLink, UserCircle } from 'lucide-react';
import type { Session } from 'next-auth';
import { ROLE_LABELS } from '@/lib/permissions';
import { SignOutButton } from './SignOutButton';
import { cn } from '@/lib/utils';

function initials(name?: string | null, email?: string | null) {
  if (name) {
    return name.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join('');
  }
  return email?.[0]?.toUpperCase() ?? '?';
}

/**
 * The sidebar's account footer — the identity anchor of the whole shell.
 *
 * Shares its open/close behaviour (outside click, Escape) with UserMenu by
 * pattern rather than by extraction: both are ~15 lines of disclosure logic
 * around genuinely different layouts (a compact topbar pill vs. a full-width
 * footer card that opens *upward*), and forcing one hook onto two different
 * shapes would cost more clarity than the duplication does.
 */
export function SidebarFooter({ session, collapsed }: { session: Session; collapsed: boolean }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const user = session.user;

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative border-t border-line p-2.5">
      {open && (
        <div
          role="menu"
          className="absolute inset-x-2.5 bottom-[calc(100%+0.5rem)] z-50 overflow-hidden rounded-xl border border-line bg-ink-3 shadow-[0_20px_50px_-20px_rgba(0,0,0,0.9)]"
        >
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

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={collapsed ? `Account menu — signed in as ${user.name ?? user.email}` : undefined}
        className={cn(
          'flex w-full items-center gap-2.5 rounded-xl px-2 py-2 text-left transition-colors duration-200',
          open ? 'bg-white/[0.05]' : 'hover:bg-white/[0.035]',
        )}
      >
        <span
          aria-hidden
          className="grid size-8 shrink-0 place-items-center rounded-lg border border-accent/25 bg-accent/[0.12] text-[0.6875rem] font-semibold text-accent"
        >
          {initials(user.name, user.email)}
        </span>
        {!collapsed && (
          <>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[0.8125rem] font-medium text-bone">{user.name ?? user.email}</span>
              <span className="block truncate text-[0.6875rem] text-muted-2">{ROLE_LABELS[user.role]}</span>
            </span>
            <ChevronsUpDown aria-hidden className="size-3.5 shrink-0 text-muted-2" />
          </>
        )}
      </button>
    </div>
  );
}
