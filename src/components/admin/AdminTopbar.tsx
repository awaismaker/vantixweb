'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChevronRight, Menu } from 'lucide-react';
import type { Session } from 'next-auth';
import { adminNav, isNavItemActive } from './nav';
import { CommandPalette } from './CommandPalette';
import { OrderNotificationBell } from './OrderNotificationBell';
import { UserMenu } from './UserMenu';
import { useBreadcrumbExtra } from './BreadcrumbContext';
import { cn } from '@/lib/utils';

/**
 * Sticky admin header: breadcrumb trail, global command palette / search,
 * notifications, account menu. The mobile nav trigger lives here too, in the
 * document flow rather than floating, so it never overlaps page content.
 *
 * The breadcrumb's first segment is always "Admin"; the second is whichever
 * nav item matches the current path; a third, optional segment comes from
 * `useBreadcrumbExtra()` — set by an individual page via `<SetBreadcrumb>`
 * (see BreadcrumbContext.tsx) when it has something more specific to show,
 * such as a lead's name.
 */
export function AdminTopbar({
  session,
  onOpenMobileNav,
}: {
  session: Session;
  onOpenMobileNav: () => void;
}) {
  const pathname = usePathname();
  const extra = useBreadcrumbExtra();

  const currentItem = adminNav
    .flatMap((group) => group.items)
    .find((item) => isNavItemActive(item, pathname));

  const crumbs = [currentItem?.label ?? 'Admin', ...(extra ? [extra] : [])];

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-ink/80 backdrop-blur-xl">
      <div className="flex h-16 items-center gap-3 px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={onOpenMobileNav}
          aria-label="Open navigation"
          className="grid size-9 shrink-0 place-items-center rounded-lg border border-line text-bone transition-colors hover:border-line-2 lg:hidden"
        >
          <Menu aria-hidden className="size-4" />
        </button>

        <nav aria-label="Breadcrumb" className="flex min-w-0 flex-1 items-center gap-1.5">
          <Link href="/admin" className="shrink-0 text-[0.8125rem] text-muted-2 transition-colors hover:text-muted">
            Admin
          </Link>
          {crumbs.map((crumb, i) => (
            <span key={`${crumb}-${i}`} className="flex min-w-0 items-center gap-1.5">
              <ChevronRight aria-hidden className="size-3.5 shrink-0 text-muted-2/60" />
              <span
                className={cn(
                  'truncate font-display text-[0.9375rem] font-semibold tracking-[-0.02em]',
                  i === crumbs.length - 1 ? 'text-bone' : 'text-muted',
                )}
              >
                {crumb}
              </span>
            </span>
          ))}
        </nav>

        <div className="hidden md:block">
          <CommandPalette session={session} />
        </div>

        <OrderNotificationBell />

        <UserMenu session={session} />
      </div>
    </header>
  );
}
