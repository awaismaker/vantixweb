/**
 * Shared vocabulary for project orders.
 *
 * Kept free of Prisma/pg imports on purpose: the public intake form, the admin
 * drawer and the API validation all read the same option lists from here, so a
 * label can never drift between the client form and the dashboard.
 */

import {
  calculatePlanTotal,
  plans,
  type DomainYears,
  type HostingYears,
} from '@/data/plans';

export const ORDER_STATUSES = ['NEW', 'REVIEWING', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  NEW: 'New',
  REVIEWING: 'Reviewing',
  IN_PROGRESS: 'In progress',
  COMPLETED: 'Completed',
  CANCELLED: 'Cancelled',
};

/** Pill colours, matched to the admin surface's existing badge language. */
export const ORDER_STATUS_STYLES: Record<OrderStatus, string> = {
  NEW: 'border-accent/35 bg-accent/10 text-accent',
  REVIEWING: 'border-sky-400/30 bg-sky-400/10 text-sky-300',
  IN_PROGRESS: 'border-amber-400/30 bg-amber-400/10 text-amber-300',
  COMPLETED: 'border-emerald-400/30 bg-emerald-400/10 text-emerald-300',
  CANCELLED: 'border-rose-400/30 bg-rose-400/10 text-rose-300',
};

export const SERVICE_TYPES = [
  'Custom Website',
  'Full-Stack Web App',
  'AI Voice Agent',
  'UI/UX Redesign',
  'E-Commerce',
] as const;
export type ServiceType = (typeof SERVICE_TYPES)[number];

/**
 * Legacy budget brackets.
 *
 * The public intake used to ask for a dollar range. It now asks for a plan and
 * a duration, but `budgetRange` remains on older rows and is still accepted by
 * the API for backwards compatibility, so the list stays here for display and
 * validation of those payloads.
 */
export const BUDGET_RANGES = ['< $500', '$500 – $1,500', '$1,500 – $3,000', '$3,000+'] as const;
export type BudgetRange = (typeof BUDGET_RANGES)[number];

/** Plans offered on the intake form, matching the tiers on the pricing page. */
export const PLAN_TIERS = ['Starter', 'Premium', 'Business', 'Unlimited'] as const;
export type PlanTier = (typeof PLAN_TIERS)[number];

/**
 * Hosting/billing terms on the order intake form, aligned with the pricing
 * cards' 1-, 2- and 4-year hosting options.
 */
export const PLAN_DURATIONS = ['1 Year', '2 Years', '4 Years'] as const;
export type PlanDuration = (typeof PLAN_DURATIONS)[number];

/**
 * Hosting terms that older order rows may still carry from before the intake
 * form matched the pricing page. They are never offered on the form any more,
 * but remain valid stored values and are displayed as-is in admin/tracking.
 */
export const LEGACY_PLAN_DURATIONS = ['3 Years', '5 Years', 'One-Time / Custom'] as const;
export type LegacyPlanDuration = (typeof LEGACY_PLAN_DURATIONS)[number];
export type StoredPlanDuration = PlanDuration | LegacyPlanDuration;

/**
 * Domain registration terms on the order intake form, aligned with the pricing
 * cards' 1-, 2-, 3-, 5- and 10-year domain options.
 */
export const DOMAIN_DURATIONS = ['1 Year', '2 Years', '3 Years', '5 Years', '10 Years'] as const;
export type DomainDuration = (typeof DOMAIN_DURATIONS)[number];

export const TIMELINES = ['Urgent / 1–2 Weeks', '1 Month', '2–3 Months', 'Flexible'] as const;
export type Timeline = (typeof TIMELINES)[number];

export type ProjectOrder = {
  id: string;
  clientName: string;
  clientEmail: string;
  clientPhone: string | null;
  companyName: string | null;
  serviceType: string;
  /** Chosen plan tier. Null on orders created before plan/duration replaced budget. */
  plan: PlanTier | null;
  /** Hosting/billing term for the chosen plan. May hold a legacy label on older rows. */
  planDuration: StoredPlanDuration | null;
  /** Domain registration term. Null on orders placed before domain selection existed. */
  domainDuration: DomainDuration | null;
  /** Legacy dollar bracket, only present on pre-plan orders. */
  budgetRange: string | null;
  timeline: string;
  projectDetails: string;
  status: OrderStatus;
  adminNotes: string | null;
  /** ISO strings — the client boundary never sees Date objects. */
  createdAt: string;
  updatedAt: string;
};

/**
 * The only order shape the public tracker API may expose. Deliberately omits
 * client contact details, project brief, admin notes and legacy budget data.
 */
export type PublicOrder = {
  id: string;
  firstName: string;
  serviceType: string;
  plan: PlanTier | null;
  planDuration: StoredPlanDuration | null;
  domainDuration: DomainDuration | null;
  timeline: string;
  status: OrderStatus;
  /** ISO strings. */
  createdAt: string;
  updatedAt: string;
};

export type OrderStats = {
  total: number;
  /** Orders submitted during the current calendar day. */
  today: number;
  new: number;
  reviewing: number;
  inProgress: number;
  completed: number;
  cancelled: number;
};

export type OrderListResponse = {
  orders: ProjectOrder[];
  stats: OrderStats;
};

export function isOrderStatus(value: unknown): value is OrderStatus {
  return typeof value === 'string' && (ORDER_STATUSES as readonly string[]).includes(value);
}

export function isServiceType(value: unknown): value is ServiceType {
  return typeof value === 'string' && (SERVICE_TYPES as readonly string[]).includes(value);
}

export function isBudgetRange(value: unknown): value is BudgetRange {
  return typeof value === 'string' && (BUDGET_RANGES as readonly string[]).includes(value);
}

export function isPlanTier(value: unknown): value is PlanTier {
  return typeof value === 'string' && (PLAN_TIERS as readonly string[]).includes(value);
}

export function isPlanDuration(value: unknown): value is PlanDuration {
  return typeof value === 'string' && (PLAN_DURATIONS as readonly string[]).includes(value);
}

export function isDomainDuration(value: unknown): value is DomainDuration {
  return typeof value === 'string' && (DOMAIN_DURATIONS as readonly string[]).includes(value);
}

export function isTimeline(value: unknown): value is Timeline {
  return typeof value === 'string' && (TIMELINES as readonly string[]).includes(value);
}

const HOSTING_YEARS_BY_DURATION: Record<PlanDuration, HostingYears> = {
  '1 Year': 1,
  '2 Years': 2,
  '4 Years': 4,
};

const DOMAIN_YEARS_BY_DURATION: Record<DomainDuration, DomainYears> = {
  '1 Year': 1,
  '2 Years': 2,
  '3 Years': 3,
  '5 Years': 5,
  '10 Years': 10,
};

/**
 * Exact plan total in PKR for a chosen plan + hosting duration + domain
 * duration, read from the same lookup matrix the pricing cards use. Returns
 * null while the selection is incomplete or uses a legacy term that has no
 * row in the current price table.
 */
export function orderPlanTotal(
  plan: string | null | undefined,
  planDuration: string | null | undefined,
  domainDuration: string | null | undefined,
): number | null {
  if (!plan || !planDuration || !domainDuration) return null;
  if (!isPlanTier(plan) || !isPlanDuration(planDuration) || !isDomainDuration(domainDuration)) return null;
  const definition = plans.find((item) => item.name === plan);
  if (!definition) return null;
  return calculatePlanTotal(
    definition,
    HOSTING_YEARS_BY_DURATION[planDuration],
    DOMAIN_YEARS_BY_DURATION[domainDuration],
  );
}

/** Formats a PKR amount the same way the pricing cards do. */
export function formatPkr(value: number): string {
  return `PKR ${value.toLocaleString('en-US')}`;
}

/** Normalise a phone number into a wa.me link, or null when it is unusable. */
export function whatsappHref(phone: string | null | undefined): string | null {
  if (!phone) return null;
  const digits = phone.replace(/[^\d]/g, '');
  if (digits.length < 7) return null;
  return `https://wa.me/${digits}`;
}

export const EMPTY_ORDER_STATS: OrderStats = {
  total: 0,
  today: 0,
  new: 0,
  reviewing: 0,
  inProgress: 0,
  completed: 0,
  cancelled: 0,
};

/** True when an order's timestamp falls on the browser's/local calendar day. */
export function isOrderToday(value: string | Date, now: Date = new Date()): boolean {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return false;
  return (
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate()
  );
}
