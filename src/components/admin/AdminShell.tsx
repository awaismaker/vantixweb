'use client';

import { useEffect, useState } from 'react';
import type { Session } from 'next-auth';
import { AdminSidebar } from './AdminSidebar';
import { AdminTopbar } from './AdminTopbar';
import { BreadcrumbProvider } from './BreadcrumbContext';
import { cn } from '@/lib/utils';

const COLLAPSE_STORAGE_KEY = 'vantage-admin-sidebar-collapsed';

/**
 * Composes the whole admin chrome: sidebar, topbar, and the padded content
 * area between them. Isolated into one Client Component so the sidebar's
 * collapse preference (persisted to localStorage) can drive the content
 * area's left padding directly — a Server Component layout has no way to
 * read localStorage before its first paint, so the state has to live here.
 *
 * Rendered once by the `(admin)/admin/layout.tsx` Server Component, which
 * keeps doing the actual work: the `requirePermission` gate and the
 * `unreadCount` query. This component only arranges pixels.
 */
export function AdminShell({
  session,
  unreadCount,
  children,
}: {
  session: Session;
  unreadCount: number;
  children: React.ReactNode;
}) {
  const [collapsed, setCollapsed] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  useEffect(() => {
    setMounted(true);
    if (window.localStorage.getItem(COLLAPSE_STORAGE_KEY) === '1') setCollapsed(true);
  }, []);

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      window.localStorage.setItem(COLLAPSE_STORAGE_KEY, next ? '1' : '0');
      return next;
    });
  };

  const isCollapsed = mounted && collapsed;

  return (
    <BreadcrumbProvider>
      <div className="min-h-svh bg-ink">
        <AdminSidebar
          session={session}
          unreadCount={unreadCount}
          collapsed={isCollapsed}
          onToggleCollapsed={toggleCollapsed}
          mobileOpen={mobileNavOpen}
          onMobileOpenChange={setMobileNavOpen}
        />
        <div
          className={cn(
            'transition-[padding-left] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]',
            isCollapsed ? 'lg:pl-[4.5rem]' : 'lg:pl-[17rem]',
          )}
        >
          <AdminTopbar session={session} onOpenMobileNav={() => setMobileNavOpen(true)} />
          <main className="px-4 py-8 sm:px-6 lg:px-8">{children}</main>
        </div>
      </div>
    </BreadcrumbProvider>
  );
}
