import type { Role } from '@/generated/prisma/enums';
import type { Session } from 'next-auth';

/**
 * The permission model, shared by server and client.
 *
 * Deliberately not `server-only`: the sidebar needs to know which links to
 * render, and duplicating the role table into a client copy is how a role gains
 * a capability in one place and not the other. The *enforcement* helpers
 * (requireSession, requirePermission) stay server-only in
 * src/server/auth/rbac.ts — this file only answers questions, it never guards.
 *
 * The Role import is type-only, so nothing from Prisma reaches the browser.
 *
 * Adding a role: add it to the Role enum in schema.prisma, then give it an
 * entry in PERMISSIONS below. TypeScript will not compile until you do, which
 * is the point — a new role cannot silently inherit anyone else's access.
 */

/**
 * Capabilities are named after what a person may do, not who they are.
 * `can(session, 'users:manage')` survives a reorganisation of the roles;
 * `role === 'OWNER'` scattered through the codebase does not.
 */
export type Permission =
  | 'admin:access'
  | 'users:manage'
  | 'settings:manage'
  | 'content:read'
  | 'content:write'
  | 'leads:read'
  | 'leads:write'
  // --- Sprint 3: CRM lead management ---
  | 'leads:status' // change a lead's pipeline status
  | 'leads:notes' // add / edit own notes
  | 'leads:assign' // (re)assign a lead to a team member
  | 'leads:archive' // archive / restore-from-archive
  | 'leads:delete' // soft delete / restore-from-trash
  | 'leads:export' // CSV / JSON export
  | 'leads:import'; // CSV import

/**
 * Sprint 3 role mapping.
 *
 * The brief describing the CRM ("Only Admin: Delete, Export, Import, Archive,
 * Assign. Managers: Edit/Update. Sales: Read/Notes/Status. Guests: no CRM
 * access.") uses role names that do not exist in this schema — Sprint 2
 * already established OWNER / ADMIN / EDITOR. Rather than add a second,
 * parallel role system, those four roles map onto the three we have:
 *
 *   spec "Admin"   -> our OWNER   (full control, including the four
 *                                  destructive/bulk capabilities)
 *   spec "Manager"  -> our ADMIN   (everything Sales can do, plus general
 *                                  edit — a superset, as "Edit/Update" implies)
 *   spec "Sales"    -> our EDITOR  (read, notes, status — day-to-day pipeline
 *                                  work, nothing destructive or bulk)
 *   spec "Guest"    -> no User row (Sprint 2's invite-only sign-in already
 *                                  means an account with no row cannot sign
 *                                  in at all, so there is no fourth role to add)
 */
export const PERMISSIONS: Record<Role, readonly Permission[]> = {
  OWNER: [
    'admin:access',
    'users:manage',
    'settings:manage',
    'content:read',
    'content:write',
    'leads:read',
    'leads:write',
    'leads:status',
    'leads:notes',
    'leads:assign',
    'leads:archive',
    'leads:delete',
    'leads:export',
    'leads:import',
  ],
  ADMIN: [
    'admin:access',
    'content:read',
    'content:write',
    'leads:read',
    'leads:write',
    'leads:status',
    'leads:notes',
  ],
  // Read-only, plus the two everyday CRM actions a sales role needs day to
  // day. Write capabilities beyond those are absent from the set rather than
  // hidden in the UI, so a hand-crafted request is refused by the same check.
  EDITOR: ['admin:access', 'content:read', 'leads:read', 'leads:status', 'leads:notes'],
};

/** A deactivated account has no capabilities, whatever its role says. */
export function can(session: Session | null, permission: Permission): boolean {
  const role = session?.user?.role;
  if (!role || !session.user.isActive) return false;
  return PERMISSIONS[role]?.includes(permission) ?? false;
}

export function hasRole(session: Session | null, ...roles: Role[]): boolean {
  const role = session?.user?.role;
  return Boolean(role && session?.user?.isActive && roles.includes(role));
}

export const ROLE_LABELS: Record<Role, string> = {
  OWNER: 'Owner',
  ADMIN: 'Administrator',
  EDITOR: 'Editor',
};

export const ROLE_DESCRIPTIONS: Record<Role, string> = {
  OWNER: 'Full control, including user management and settings.',
  ADMIN: 'Manages business data. No user management.',
  EDITOR: 'Read-only access to the admin area.',
};
