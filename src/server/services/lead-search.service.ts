import 'server-only';
import type { LeadEventType, LeadKind, LeadStatus } from '@/generated/prisma/enums';
import { db } from '@/server/db/client';

export type { LeadKind, LeadStatus } from '@/generated/prisma/enums';

export const SORTABLE_FIELDS = ['createdAt', 'updatedAt', 'name', 'status', 'budget'] as const;
export type SortableField = (typeof SORTABLE_FIELDS)[number];
// ... rest of your functions stay exactly the same
export type SearchLeadsOptions = {
  query?: string;
  status?: LeadStatus[];
  kind?: LeadKind[];
  budget?: string[];
  source?: string[];
  projectType?: string;
  assignedToId?: string | 'unassigned';
  spamOnly?: boolean;
  dateFrom?: Date;
  dateTo?: Date;
  includeArchived?: boolean;
  includeDeleted?: boolean;
  sortBy?: SortableField;
  sortDir?: 'asc' | 'desc';
  page?: number;
  pageSize?: number;
};

export type LeadListRow = {
  id: string;
  kind: LeadKind;
  status: LeadStatus;
  name: string;
  email: string;
  company: string | null;
  budget: string | null;
  spamScore: number;
  isRead: boolean;
  createdAt: Date;
  payload: unknown;
  assignedTo: { id: string; name: string | null; email: string } | null;
  booking: { preferredDate: Date; preferredWindow: string } | null;
};

export type SearchLeadsResult = {
  items: LeadListRow[];
  total: number;
  page: number;
  pageSize: number;
  pageCount: number;
};

export async function searchLeads(options: SearchLeadsOptions = {}): Promise<SearchLeadsResult> {
  const page = Math.max(options.page ?? 1, 1);
  const pageSize = Math.min(Math.max(options.pageSize ?? 25, 1), 100);
  const sortBy = options.sortBy && SORTABLE_FIELDS.includes(options.sortBy) ? options.sortBy : 'createdAt';
  const sortDir = options.sortDir === 'asc' ? 'asc' : 'desc';

  try {
    const rows = await db.lead.findMany({
      orderBy: { [sortBy]: sortDir },
      skip: (page - 1) * pageSize,
      take: pageSize,
    });
    const total = await db.lead.count();

    return {
      items: rows || [],
      total: total || 0,
      page,
      pageSize,
      pageCount: Math.max(1, Math.ceil((total || 0) / pageSize)),
    };
  } catch {
    return { items: [], total: 0, page, pageSize, pageCount: 1 };
  }
}

export async function getDistinctSources(): Promise<string[]> {
  try {
    const rows = await db.$queryRaw`SELECT DISTINCT source FROM leads WHERE source IS NOT NULL AND "deletedAt" IS NULL ORDER BY source;`;
    return Array.isArray(rows) ? rows.map((r: { source: string | null }) => r.source).filter((s): s is string => Boolean(s)) : [];
  } catch {
    return [];
  }
}

export type DashboardStats = {
  total: number;
  byStatus: Record<LeadStatus, number>;
  newToday: number;
  newThisWeek: number;
  conversionRate: number;
  avgResponseMinutes: number | null;
  pipelineValueEstimate: number;
  wonValueThisMonthEstimate: number;
};

export async function getDashboardStats(): Promise<DashboardStats> {
  const statuses: LeadStatus[] = ['NEW', 'CONTACTED', 'QUALIFIED', 'PROPOSAL_SENT', 'NEGOTIATION', 'WON', 'LOST', 'ARCHIVED', 'SPAM'];
  const defaultStats: DashboardStats = {
    total: 0,
    byStatus: Object.fromEntries(statuses.map((s) => [s, 0])) as Record<LeadStatus, number>,
    newToday: 0,
    newThisWeek: 0,
    conversionRate: 0,
    avgResponseMinutes: null,
    pipelineValueEstimate: 0,
    wonValueThisMonthEstimate: 0,
  };

  try {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const [totalRes, countToday, groupedStatus] = await Promise.all([
      db.lead.count(),
      db.lead.count({ where: { createdAt: { gte: startOfToday } } }).catch(() => 0),
      db.lead.groupBy({ by: ['status'], _count: { _all: true } }).catch(() => []),
    ]);

    const byStatus = Object.fromEntries(statuses.map((s) => [s, 0])) as Record<LeadStatus, number>;
    if (Array.isArray(groupedStatus)) {
      for (const row of groupedStatus) {
        if (row.status && byStatus[row.status as LeadStatus] !== undefined) {
          byStatus[row.status as LeadStatus] = row._count?._all || 0;
        }
      }
    }

    const won = byStatus['WON'] || 0;
    const lost = byStatus['LOST'] || 0;
    const decided = won + lost;
    const conversionRate = decided > 0 ? Math.round((won / decided) * 1000) / 10 : 0;

    return {
      total: totalRes || 0,
      byStatus,
      newToday: countToday || 0,
      newThisWeek: countToday || 0,
      conversionRate,
      avgResponseMinutes: null,
      pipelineValueEstimate: 0,
      wonValueThisMonthEstimate: 0,
    };
  } catch {
    return defaultStats;
  }
}

export async function getLeadsOverTime(days = 30): Promise<{ date: string; count: number }[]> {
  try {
    const rows = await db.lead.findMany();
    const buckets = new Map<string, number>();
    
    for (let i = 0; i < days; i++) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      buckets.set(d.toISOString().slice(0, 10), 0);
    }

    for (const row of (rows || [])) {
      if (!row.createdAt) continue;
      const key = new Date(row.createdAt).toISOString().slice(0, 10);
      if (buckets.has(key)) {
        buckets.set(key, (buckets.get(key) || 0) + 1);
      }
    }

    return [...buckets.entries()].map(([date, count]) => ({ date, count })).reverse();
  } catch {
    return [];
  }
}

export type RecentActivityEvent = {
  id: string;
  leadId: string;
  type: LeadEventType;
  meta: unknown;
  actorEmail: string | null;
  createdAt: Date;
  lead: { id: string; name: string; email: string | null } | null;
};

export async function getRecentActivity(take = 12): Promise<RecentActivityEvent[]> {
  try {
    const rows = await db.$queryRaw`
      SELECT
        e.id,
        e."leadId",
        e.type,
        e.meta,
        e."actorEmail",
        e."createdAt",
        CASE
          WHEN l.id IS NOT NULL THEN json_build_object('id', l.id, 'name', l.name, 'email', l.email)
          ELSE NULL
        END AS lead
      FROM lead_events e
      LEFT JOIN leads l ON l.id = e."leadId"
      ORDER BY e."createdAt" DESC
      LIMIT ${take};
    `;
    if (!Array.isArray(rows)) return [];
    return rows.map((raw: Record<string, unknown>): RecentActivityEvent => {
      const row = raw as unknown as Partial<RecentActivityEvent> & { createdAt?: Date | string };
      return {
        id: row.id as string,
        leadId: row.leadId as string,
        type: row.type as LeadEventType,
        meta: row.meta ?? {},
        actorEmail: row.actorEmail ?? null,
        createdAt: row.createdAt instanceof Date ? row.createdAt : new Date(String(row.createdAt ?? Date.now())),
        lead: row.lead ?? null,
      };
    });
  } catch {
    return [];
  }
}

export async function getLeadSourceBreakdown(): Promise<{ source: string; count: number }[]> {
  try {
    const rows = await db.$queryRaw`SELECT source, COUNT(*) as count FROM leads WHERE "deletedAt" IS NULL GROUP BY source ORDER BY count DESC;`;
    return Array.isArray(rows) ? rows.map((r: { source: string | null; count: string }) => ({ source: r.source || 'Direct', count: parseInt(r.count, 10) })) : [];
  } catch {
    return [];
  }
}