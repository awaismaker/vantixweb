import type { Metadata } from 'next';
import { requirePermission } from '@/server/auth/rbac';
import { can } from '@/lib/permissions';
import { searchLeads, getDistinctSources, type SortableField } from '@/server/services/lead-search.service';
import type { LeadStatus } from '@/generated/prisma/enums';
import { LeadsToolbar } from '@/components/admin/leads/LeadsToolbar';
import { LeadsTable, type LeadRow } from '@/components/admin/leads/LeadsTable';
import { Pagination } from '@/components/admin/leads/Pagination';

export const metadata: Metadata = { title: 'Leads' };
export const dynamic = 'force-dynamic';

type SearchParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function LeadsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const session = await requirePermission('leads:read', '/admin/leads');
  const params = await searchParams;

  const statusParam = first(params.status);
  const status: LeadStatus[] | undefined =
    statusParam && statusParam !== 'ALL' ? [statusParam as LeadStatus] : undefined;

  const page = Number(first(params.page)) || 1;
  const sortBy = (first(params.sort) as SortableField | undefined) ?? 'createdAt';
  const sortDir = first(params.dir) === 'asc' ? 'asc' : 'desc';

  const [result, sources] = await Promise.all([
    searchLeads({
      query: first(params.q),
      status,
      budget: first(params.budget) ? [first(params.budget)!] : undefined,
      source: first(params.source) ? [first(params.source)!] : undefined,
      includeArchived: statusParam === 'ALL',
      sortBy,
      sortDir,
      page,
      pageSize: 25,
    }),
    getDistinctSources(),
  ]);

  const rows: LeadRow[] = result.items.map((lead) => ({
    id: lead.id,
    kind: lead.kind,
    status: lead.status,
    name: lead.name,
    email: lead.email,
    company: lead.company,
    budget: lead.budget,
    spamScore: lead.spamScore,
    isRead: lead.isRead,
    createdAt: lead.createdAt.toISOString(),
    payload: lead.payload,
    assignedTo: lead.assignedTo,
    booking: lead.booking ? { preferredDate: lead.booking.preferredDate.toISOString(), preferredWindow: lead.booking.preferredWindow } : null,
  }));

  const buildHref = (targetPage: number) => {
    const next = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
      const v = first(value);
      if (v) next.set(key, v);
    }
    next.set('page', String(targetPage));
    return `/admin/leads?${next.toString()}`;
  };

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <div className="flex items-baseline justify-between gap-4">
        <div>
          <h2 className="font-display text-[1.75rem] font-semibold tracking-[-0.035em] text-sheen">Leads</h2>
          <p className="mt-2 text-[0.9375rem] text-muted">Every submission from the public site, in one pipeline.</p>
        </div>
        <p className="hidden shrink-0 text-[0.8125rem] text-muted-2 sm:block">
          {result.total} lead{result.total === 1 ? '' : 's'} total
        </p>
      </div>

      <LeadsToolbar
        sources={sources}
        canExport={can(session, 'leads:export')}
        canImport={can(session, 'leads:import')}
      />

      <LeadsTable
        leads={rows}
        canBulkStatus={can(session, 'leads:status')}
        canArchive={can(session, 'leads:archive')}
        canDelete={can(session, 'leads:delete')}
        canExport={can(session, 'leads:export')}
      />

      <Pagination page={result.page} pageCount={result.pageCount} total={result.total} pageSize={result.pageSize} buildHref={buildHref} />
    </div>
  );
}
