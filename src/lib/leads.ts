import type { LeadEventType, LeadKind, LeadStatus } from '@/generated/prisma/enums';
import { BUDGET_MIDPOINTS, BUDGET_OPTIONS } from '@/lib/validation/lead';

/**
 * Pure lead presentation helpers, shared by server pages and client badges.
 *
 * Not `server-only`: status labels and colours are exactly the kind of thing
 * that must render identically wherever a lead appears, so the sidebar badge,
 * the inbox table and the detail page all import the same map rather than
 * three components independently deciding what "QUALIFIED" looks like.
 *
 * Only `LeadStatus`/`LeadKind`/`LeadEventType` are imported, and only as
 * types-via-enum-values (Prisma emits enums as real JS objects, not just
 * types, but they carry no runtime dependency on the database or Node APIs) -
 * safe for a client bundle.
 */

export const STATUS_LABELS: Record<LeadStatus, string> = {
  NEW: 'New',
  CONTACTED: 'Contacted',
  QUALIFIED: 'Qualified',
  PROPOSAL_SENT: 'Proposal sent',
  NEGOTIATION: 'Negotiation',
  WON: 'Won',
  LOST: 'Lost',
  ARCHIVED: 'Archived',
  SPAM: 'Spam',
};

/** Tailwind classes for a status pill. Kept in one map so a new status cannot ship without a colour. */
export const STATUS_STYLES: Record<LeadStatus, string> = {
  NEW: 'border-accent/30 bg-accent/[0.1] text-accent',
  CONTACTED: 'border-sky-400/25 bg-sky-400/10 text-sky-300',
  QUALIFIED: 'border-violet-400/25 bg-violet-400/10 text-violet-300',
  PROPOSAL_SENT: 'border-amber-400/25 bg-amber-400/10 text-amber-300',
  NEGOTIATION: 'border-amber-400/25 bg-amber-400/10 text-amber-300',
  WON: 'border-emerald-400/25 bg-emerald-400/10 text-emerald-300',
  LOST: 'border-line-2 bg-white/[0.04] text-muted-2',
  ARCHIVED: 'border-line-2 bg-white/[0.03] text-muted-2',
  SPAM: 'border-red-400/25 bg-red-400/10 text-red-300',
};

/** Statuses that count as "the pipeline is still moving" for stats and default inbox filtering. */
export const ACTIVE_STATUSES: LeadStatus[] = [
  'NEW',
  'CONTACTED',
  'QUALIFIED',
  'PROPOSAL_SENT',
  'NEGOTIATION',
];

export const CLOSED_STATUSES: LeadStatus[] = ['WON', 'LOST', 'ARCHIVED', 'SPAM'];

/** Legal next steps from a given status. Not enforced server-side (an OWNER can always correct a mistake) — used only to keep the status dropdown honest about the normal flow. */
export const STATUS_FLOW: Record<LeadStatus, LeadStatus[]> = {
  NEW: ['CONTACTED', 'QUALIFIED', 'ARCHIVED', 'SPAM', 'LOST'],
  CONTACTED: ['QUALIFIED', 'PROPOSAL_SENT', 'ARCHIVED', 'LOST'],
  QUALIFIED: ['PROPOSAL_SENT', 'NEGOTIATION', 'ARCHIVED', 'LOST'],
  PROPOSAL_SENT: ['NEGOTIATION', 'WON', 'LOST', 'ARCHIVED'],
  NEGOTIATION: ['PROPOSAL_SENT', 'WON', 'LOST', 'ARCHIVED'],
  WON: ['ARCHIVED'],
  LOST: ['NEW', 'ARCHIVED'],
  ARCHIVED: ['NEW'],
  SPAM: ['NEW'],
};

export const KIND_LABELS: Record<LeadKind, string> = {
  PROJECT_ENQUIRY: 'Project enquiry',
  DISCOVERY_CALL: 'Discovery call',
  START_PROJECT_ORDER: 'Start-project brief',
};

export const EVENT_LABELS: Record<LeadEventType, string> = {
  CREATED: 'Lead created',
  STATUS_CHANGED: 'Status changed',
  NOTE_ADDED: 'Note added',
  EMAIL_SENT: 'Email sent',
  EMAIL_FAILED: 'Email failed to send',
  MARKED_SPAM: 'Marked as spam',
  EXPORTED: 'Exported',
  ERASED: 'Erased (retention)',
  ASSIGNED: 'Assigned',
  UNASSIGNED: 'Unassigned',
  ARCHIVED: 'Archived',
  RESTORED: 'Restored',
  VIEWED: 'First viewed',
  MARKED_READ: 'Marked as read',
  MARKED_UNREAD: 'Marked as unread',
  DELETED: 'Deleted',
  IMPORTED: 'Imported',
};

export type LeadPriority = 'high' | 'standard' | 'low';

export const PRIORITY_LABELS: Record<LeadPriority, string> = {
  high: 'High',
  standard: 'Standard',
  low: 'Low',
};

export const PRIORITY_STYLES: Record<LeadPriority, string> = {
  high: 'border-accent/35 bg-accent/[0.12] text-accent',
  standard: 'border-line-2 bg-white/[0.03] text-muted',
  low: 'border-line bg-white/[0.02] text-muted-2',
};

/**
 * Derived, advisory priority — never persisted, recomputed on every render.
 *
 * There is no `priority` column: the sprint asks for a priority badge but
 * defines no scoring rule, and inventing a whole persisted, editable priority
 * system is a bigger feature than "add a badge". Instead priority is inferred
 * from signals that already exist — budget tier and lead kind (a booked call
 * is higher intent than a form fill) — and a genuinely suspicious spam score
 * pulls it down regardless of budget. Being explicit that this is a heuristic
 * (via PRIORITY_LABELS reading "High/Standard/Low", not "P0/P1/P2") keeps it
 * honest about what it is.
 */
export function derivePriority(lead: {
  kind: LeadKind;
  budget?: string | null;
  spamScore: number;
  status: LeadStatus;
}): LeadPriority {
  if (lead.spamScore >= 40 || lead.status === 'SPAM') return 'low';

  const budgetValue = lead.budget && lead.budget in BUDGET_MIDPOINTS ? BUDGET_MIDPOINTS[lead.budget as (typeof BUDGET_OPTIONS)[number]] : 0;

  if (lead.kind === 'DISCOVERY_CALL' || budgetValue >= BUDGET_MIDPOINTS['$5,000 – $10,000']) {
    return 'high';
  }

  return 'standard';
}

/** Rough monetary value of a budget bracket, or null when the lead has none on file. */
export function estimateBudgetValue(budget?: string | null): number | null {
  if (!budget || !(budget in BUDGET_MIDPOINTS)) return null;
  const value = BUDGET_MIDPOINTS[budget as (typeof BUDGET_OPTIONS)[number]];
  return value > 0 ? value : null;
}
