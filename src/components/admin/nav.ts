import type { LucideIcon } from 'lucide-react';
import { LayoutDashboard, Users, Inbox, FileText, Settings, UserCircle, Mic, ClipboardList } from 'lucide-react';
import type { Permission } from '@/lib/permissions';

/**
 * Admin navigation, declared once and filtered by capability.
 *
 * The `permission` field is what a link needs to be *visible*. It is not what
 * protects the page — every route enforces its own requirement server-side.
 * Hiding a link the user cannot use is a courtesy; the page refusing to render
 * is the control.
 *
 * `comingSoon` marks routes whose shell exists but whose feature belongs to a
 * later sprint, so the navigation shows the shape of the product without
 * pretending the functionality is there.
 */
export type AdminNavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
  permission: Permission;
  exact?: boolean;
  comingSoon?: boolean;
  /** Additional live URLs that belong to this item (kept active in the sidebar and breadcrumb). */
  aliases?: string[];
  /** Marks this item as the one that should carry the unread-lead count badge. */
  showUnreadBadge?: boolean;
};

export type AdminNavGroup = {
  title: string;
  items: AdminNavItem[];
};

/** Whether `pathname` belongs to a nav item, including its legacy alias routes. */
export function isNavItemActive(item: AdminNavItem, pathname: string): boolean {
  const hrefs = [item.href, ...(item.aliases ?? [])];
  return hrefs.some((href) => (item.exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`)));
}

export const adminNav: AdminNavGroup[] = [
  {
    title: 'Overview',
    items: [
      { label: 'Dashboard', href: '/admin', icon: LayoutDashboard, permission: 'admin:access', exact: true },
    ],
  },
  {
    title: 'Business',
    items: [
      { label: 'Orders', href: '/admin/orders', icon: ClipboardList, permission: 'leads:read' },
      { label: 'Leads', href: '/admin/leads', icon: Inbox, permission: 'leads:read', showUnreadBadge: true },
      // `/admin/voice` is kept as a live alias for old bookmarks, while
      // `/admin/voice-assistant` is the canonical URL.
      {
        label: 'Voice Assistant',
        href: '/admin/voice-assistant',
        aliases: ['/admin/voice'],
        icon: Mic,
        permission: 'admin:access',
      },
      { label: 'Content', href: '/admin/content', icon: FileText, permission: 'content:read', comingSoon: true },
    ],
  },
  {
    title: 'Account',
    items: [
      { label: 'Profile', href: '/admin/profile', icon: UserCircle, permission: 'admin:access' },
      { label: 'Users', href: '/admin/users', icon: Users, permission: 'users:manage', comingSoon: true },
      { label: 'Settings', href: '/admin/settings', icon: Settings, permission: 'settings:manage' },
    ],
  },
];
