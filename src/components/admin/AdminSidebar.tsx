'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { X, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import type { Session } from 'next-auth';
import { motion } from 'framer-motion';
import { adminNav, isNavItemActive } from './nav';
import { SidebarFooter } from './SidebarFooter';
import { can } from '@/lib/permissions';
import { site } from '@/lib/site';
import { cn } from '@/lib/utils';
import { LogoMark } from '@/components/ui/Logo';

export const SIDEBAR_WIDTH_EXPANDED = '17rem';
export const SIDEBAR_WIDTH_COLLAPSED = '4.5rem';

/**
 * Admin navigation.
 *
 * One component serves three shapes: a collapsible fixed rail from lg
 * upward, and a slide-over drawer below it (which ignores `collapsed` — a
 * mobile drawer that opens to icon-only would be pointless, since it is
 * already hidden until summoned). Duplicating the markup into separate
 * desktop and mobile components is how navigation drifts out of sync.
 *
 * Receives the session as a prop rather than calling useSession(). The layout
 * has already resolved it server-side, so passing it down avoids a second
 * round trip and a loading state that would otherwise flash on every page.
 */
export function AdminSidebar({
  session,
  unreadCount = 0,
  collapsed,
  onToggleCollapsed,
  mobileOpen,
  onMobileOpenChange,
}: {
  session: Session;
  unreadCount?: number;
  collapsed: boolean;
  onToggleCollapsed: () => void;
  mobileOpen: boolean;
  onMobileOpenChange: (open: boolean) => void;
}) {
  const pathname = usePathname();

  useEffect(() => onMobileOpenChange(false), [pathname]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : '';
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onMobileOpenChange(false);
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [mobileOpen]); // eslint-disable-line react-hooks/exhaustive-deps

  const visibleGroups = adminNav
    .map((group) => ({ ...group, items: group.items.filter((item) => can(session, item.permission)) }))
    .filter((group) => group.items.length > 0);

  function content(isCollapsed: boolean) {
    return (
      <div className="flex h-full flex-col">
        <div className={cn('flex items-center gap-2.5 px-4 py-5', isCollapsed && 'justify-center px-2')}>
          <Link href="/admin" className="inline-flex shrink-0 items-center gap-2.5" aria-label={`${site.wordmark} admin — dashboard`}>
            <LogoMark className="size-7" />
            {!isCollapsed && (
              <span className="font-display text-[1rem] font-semibold tracking-[-0.03em] text-bone">
                {site.wordmark}
              </span>
            )}
          </Link>
          {!isCollapsed && (
            <button
              type="button"
              onClick={() => onMobileOpenChange(false)}
              aria-label="Close navigation"
              className="ml-auto grid size-8 place-items-center rounded-lg text-muted transition-colors hover:text-bone lg:hidden"
            >
              <X className="size-4" />
            </button>
          )}
        </div>

        <nav aria-label="Admin" className="flex-1 overflow-y-auto px-2.5 py-2">
          {visibleGroups.map((group) => (
            <div key={group.title} className="mb-5">
              {!isCollapsed && (
                <h2 className="px-2.5 pb-2 text-[0.625rem] font-medium uppercase tracking-[0.2em] text-muted-2">
                  {group.title}
                </h2>
              )}
              <ul className="space-y-0.5">
                {group.items.map((item) => {
                  const active = isNavItemActive(item, pathname);
                  const Icon = item.icon;

                  // Not-yet-built destinations render as disabled text rather
                  // than links, so nothing in the shell leads to a 404.
                  if (item.comingSoon) {
                    return (
                      <li key={item.href}>
                        <span
                          aria-disabled
                          title={isCollapsed ? `${item.label} — available in a later release` : 'Available in a later release'}
                          className={cn(
                            'flex cursor-not-allowed items-center gap-3 rounded-lg px-2.5 py-2 text-[0.875rem] text-muted-2/60',
                            isCollapsed && 'justify-center px-0',
                          )}
                        >
                          <Icon aria-hidden className="size-4 shrink-0" />
                          {!isCollapsed && (
                            <>
                              <span className="flex-1">{item.label}</span>
                              <span className="rounded-full border border-line px-1.5 py-0.5 text-[0.5625rem] uppercase tracking-[0.1em]">
                                Soon
                              </span>
                            </>
                          )}
                        </span>
                      </li>
                    );
                  }

                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        aria-current={active ? 'page' : undefined}
                        title={isCollapsed ? item.label : undefined}
                        className={cn(
                          'relative flex items-center gap-3 rounded-lg px-2.5 py-2 text-[0.875rem] transition-colors duration-200',
                          isCollapsed && 'justify-center px-0',
                          active ? 'text-bone' : 'text-muted hover:bg-white/[0.035] hover:text-bone',
                        )}
                      >
                        {active && (
                          <motion.span
                            layoutId="admin-nav-active"
                            transition={{ type: 'spring', stiffness: 500, damping: 40 }}
                            className="absolute inset-0 rounded-lg bg-white/[0.06] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08)]"
                          />
                        )}
                        {active && (
                          <span
                            aria-hidden
                            className="absolute left-0 top-1/2 h-4 w-[2.5px] -translate-y-1/2 rounded-r-full bg-accent"
                          />
                        )}
                        <Icon aria-hidden className={cn('relative z-10 size-4 shrink-0', active && 'text-accent')} />
                        {!isCollapsed && (
                          <>
                            <span className="relative z-10 flex-1">{item.label}</span>
                            {item.showUnreadBadge && unreadCount > 0 && (
                              <span className="relative z-10 grid min-w-[1.25rem] place-items-center rounded-full bg-accent px-1.5 py-0.5 text-[0.6875rem] font-semibold leading-none text-ink tnum">
                                {unreadCount > 99 ? '99+' : unreadCount}
                              </span>
                            )}
                          </>
                        )}
                        {isCollapsed && item.showUnreadBadge && unreadCount > 0 && (
                          <span className="absolute right-1.5 top-1.5 size-1.5 rounded-full bg-accent" />
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        {!isCollapsed && (
          <button
            type="button"
            onClick={onToggleCollapsed}
            className="mx-2.5 mb-1 hidden items-center gap-2.5 rounded-lg px-2.5 py-2 text-[0.8125rem] text-muted-2 transition-colors hover:bg-white/[0.035] hover:text-muted lg:flex"
          >
            <PanelLeftClose aria-hidden className="size-4 shrink-0" />
            Collapse
          </button>
        )}
        {isCollapsed && (
          <button
            type="button"
            onClick={onToggleCollapsed}
            title="Expand sidebar"
            className="mx-2.5 mb-1 hidden items-center justify-center rounded-lg px-0 py-2 text-muted-2 transition-colors hover:bg-white/[0.035] hover:text-muted lg:flex"
          >
            <PanelLeftOpen aria-hidden className="size-4 shrink-0" />
          </button>
        )}

        <SidebarFooter session={session} collapsed={isCollapsed} />
      </div>
    );
  }

  return (
    <>
      {/* Desktop rail */}
      <aside
        style={{ width: collapsed ? SIDEBAR_WIDTH_COLLAPSED : SIDEBAR_WIDTH_EXPANDED }}
        className="fixed inset-y-0 left-0 z-40 hidden border-r border-line bg-ink-2/60 backdrop-blur-xl transition-[width] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] lg:block"
      >
        {content(collapsed)}
      </aside>

      {/* Mobile drawer — its trigger lives in AdminTopbar, in the document flow */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Close navigation"
            onClick={() => onMobileOpenChange(false)}
            className="absolute inset-0 bg-ink/80 backdrop-blur-sm"
          />
          <aside className="absolute inset-y-0 left-0 w-[17rem] border-r border-line bg-ink-2 shadow-[0_0_60px_rgba(0,0,0,0.6)]">
            {content(false)}
          </aside>
        </div>
      )}
    </>
  );
}
