import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ExternalLink, ShieldAlert, ShieldCheck } from 'lucide-react';
import { requirePermission } from '@/server/auth/rbac';
import { can } from '@/lib/permissions';
import { NotFoundError } from '@/server/errors';
import * as leadService from '@/server/services/lead.service';
import { listAuditLog } from '@/server/services/audit.service';
import { KIND_LABELS, estimateBudgetValue } from '@/lib/leads';
import { StatusBadge, KindBadge, PriorityBadge } from '@/components/admin/leads/Badges';
import { StatusSelect } from '@/components/admin/leads/StatusSelect';
import { AssignSelect } from '@/components/admin/leads/AssignSelect';
import { LeadActions } from '@/components/admin/leads/LeadActions';
import { NotesPanel } from '@/components/admin/leads/NotesPanel';
import { Timeline } from '@/components/admin/leads/Timeline';
import { CopyButton } from '@/components/admin/leads/CopyButton';
import { Panel, PanelHeader } from '@/components/admin/Panel';
import { FadeIn } from '@/components/admin/ui/FadeIn';
import { SetBreadcrumb } from '@/components/admin/BreadcrumbContext';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  try {
    const lead = await leadService.getLeadById(id);
    if (!lead) return { title: 'Lead' };
    return { title: lead.name };
  } catch {
    return { title: 'Lead' };
  }
}

const dateFormatter = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeStyle: 'short' });
const dateOnlyFormatter = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium' });
const currencyFormatter = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-[0.6875rem] uppercase tracking-[0.14em] text-muted-2">{label}</dt>
      <dd className="mt-1 text-[0.875rem] text-bone/90">{children}</dd>
    </div>
  );
}

export default async function LeadDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await requirePermission('leads:read', '/admin/leads');
  const { id } = await params;

  let lead: Awaited<ReturnType<typeof leadService.getLeadById>>;
  try {
    lead = await leadService.getLeadById(id);
  } catch (error) {
    if (error instanceof NotFoundError) notFound();
    throw error;
  }
  if (!lead) notFound();

  const actor = { id: session.user.id, email: session.user.email ?? '', name: session.user.name };

  // First-view tracking: a courtesy side effect, not a critical path — see
  // recordLeadViewed's own guard against re-logging on every reload.
  await leadService.recordLeadViewed(id, actor);

  const [history, assignableUsers, auditEntries] = await Promise.all([
    leadService.getLeadHistoryByEmail(lead.email, lead.id),
    leadService.getAssignableUsers(),
    session.user.role === 'OWNER' ? listAuditLog({ entityType: 'Lead', entityId: lead.id, take: 30 }) : Promise.resolve([]),
  ]);

  const payload = (lead.payload ?? {}) as { services?: string[]; projectType?: string; timeline?: string; packageName?: string };
  const budgetEstimate = estimateBudgetValue(lead.budget);
  const isOwner = session.user.role === 'OWNER';

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <SetBreadcrumb label={lead.name} />

      {lead.deletedAt && (
        <div className="flex items-center gap-2.5 rounded-xl border border-red-400/25 bg-red-400/[0.06] px-4 py-3 text-[0.875rem] text-red-200">
          <ShieldAlert className="size-4 shrink-0" />
          This lead was deleted on {dateFormatter.format(lead.deletedAt)}. It is hidden from the inbox.
        </div>
      )}

      {/* ---- Header ---- */}
      <FadeIn className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-[1.5rem] font-semibold tracking-[-0.03em] text-sheen">{lead.name}</h2>
            <StatusBadge status={lead.status} />
            <KindBadge kind={lead.kind} />
            <PriorityBadge lead={lead} />
          </div>
          <p className="mt-1.5 text-[0.875rem] text-muted">
            {lead.email} · Submitted {dateFormatter.format(lead.createdAt)}
          </p>
        </div>
        <LeadActions
          leadId={lead.id}
          status={lead.status}
          deletedAt={lead.deletedAt?.toISOString() ?? null}
          isRead={lead.isRead}
          canArchive={can(session, 'leads:archive')}
          canDelete={can(session, 'leads:delete')}
        />
      </FadeIn>

      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        {/* ---- Main column ---- */}
        <div className="space-y-6">
          <Panel>
            <PanelHeader title="Message" />
            <div className="p-6">
              <p className="whitespace-pre-wrap text-[0.9375rem] leading-relaxed text-bone/90">
                {lead.message || <span className="text-muted-2">No message provided.</span>}
              </p>
            </div>
          </Panel>

          <Panel>
            <PanelHeader title="Project details" />
            <dl className="grid gap-5 p-6 sm:grid-cols-2">
              <Field label="Kind">{KIND_LABELS[lead.kind]}</Field>
              <Field label="Budget">
                {lead.budget ?? '—'}
                {budgetEstimate ? ` (~${currencyFormatter.format(budgetEstimate)})` : ''}
              </Field>
              {payload.projectType && <Field label="Project type">{payload.projectType}</Field>}
              {payload.packageName && <Field label="Package">{payload.packageName}</Field>}
              {payload.timeline && <Field label="Timeline">{payload.timeline}</Field>}
              {payload.services && payload.services.length > 0 && (
                <Field label="Services requested">{payload.services.join(', ')}</Field>
              )}
              {lead.booking && (
                <>
                  <Field label="Preferred date">{dateOnlyFormatter.format(lead.booking.preferredDate)}</Field>
                  <Field label="Preferred window">{lead.booking.preferredWindow}</Field>
                  <Field label="Time zone">{lead.booking.timezone}</Field>
                  <Field label="Confirmed">{lead.booking.confirmedAt ? dateFormatter.format(lead.booking.confirmedAt) : 'Not yet'}</Field>
                </>
              )}
            </dl>
          </Panel>

          <Panel>
            <PanelHeader title="Notes" description="Internal only — never shown to the client." />
            <div className="p-6">
              <NotesPanel
                leadId={lead.id}
                notes={lead.notes.map((n) => ({
                  id: n.id,
                  authorId: n.authorId,
                  authorName: n.authorName ?? n.authorEmail ?? 'Team member',
                  authorEmail: n.authorEmail ?? '',
                  content: n.content,
                  history: Array.isArray(n.history) ? (n.history as { content: string; editedAt: string }[]) : [],
                  createdAt: n.createdAt.toISOString(),
                  updatedAt: n.updatedAt.toISOString(),
                }))}
                currentUserId={session.user.id}
                isOwner={isOwner}
              />
            </div>
          </Panel>

          <Panel>
            <PanelHeader title="Activity timeline" description="Every change to this lead, in order." />
            <Timeline
              events={lead.events.map((e) => ({
                id: e.id,
                type: e.type,
                meta: e.meta,
                actorEmail: e.actorEmail,
                createdAt: e.createdAt.toISOString(),
              }))}
            />
          </Panel>

          {isOwner && auditEntries.length > 0 && (
            <Panel className="border-line-2">
              <PanelHeader
                title="Audit trail"
                description="Compliance record — visible to owners only."
                action={<ShieldCheck aria-hidden className="size-4 shrink-0 text-muted-2" />}
              />
              <ul className="divide-y divide-line">
                {auditEntries.map((entry: { id: string; action: string; actorEmail: string | null; createdAt: Date }) => (
                  <li key={entry.id} className="flex flex-wrap items-center justify-between gap-2 px-6 py-3 text-[0.8125rem] transition-colors hover:bg-white/[0.015]">
                    <span className="text-bone/90">{entry.action}</span>
                    <span className="text-muted-2 tnum">
                      {entry.actorEmail ?? 'System'} · {dateFormatter.format(entry.createdAt)}
                    </span>
                  </li>
                ))}
              </ul>
            </Panel>
          )}
        </div>

        {/* ---- Sidebar ---- */}
        <div className="space-y-6">
          <Panel>
            <PanelHeader title="Pipeline" />
            <div className="space-y-4 p-6">
              <div>
                <p className="mb-1.5 text-[0.6875rem] uppercase tracking-[0.14em] text-muted-2">Status</p>
                <StatusSelect leadId={lead.id} status={lead.status} />
              </div>
              {can(session, 'leads:assign') ? (
                <div>
                  <p className="mb-1.5 text-[0.6875rem] uppercase tracking-[0.14em] text-muted-2">Assigned to</p>
                  <AssignSelect leadId={lead.id} assignedToId={lead.assignedToId} users={assignableUsers} />
                </div>
              ) : (
                <Field label="Assigned to">{lead.assignedTo ? (lead.assignedTo.name ?? lead.assignedTo.email) : 'Unassigned'}</Field>
              )}
            </div>
          </Panel>

          <Panel>
            <PanelHeader title="Contact" />
            <dl className="space-y-4 p-6">
              <Field label="Email">
                <span className="flex items-center justify-between gap-2">
                  {lead.email}
                  <CopyButton value={lead.email} label="email" />
                </span>
              </Field>
              {lead.phone && (
                <Field label="Phone">
                  <span className="flex items-center justify-between gap-2">
                    {lead.phone}
                    <CopyButton value={lead.phone} label="phone" />
                  </span>
                </Field>
              )}
              {lead.company && <Field label="Company">{lead.company}</Field>}
              {lead.website && (
                <Field label="Website">
                  <a
                    href={lead.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-accent hover:underline"
                  >
                    {lead.website.replace(/^https?:\/\//, '')}
                    <ExternalLink className="size-3" />
                  </a>
                </Field>
              )}
            </dl>
          </Panel>

          <Panel>
            <PanelHeader title="Metadata" />
            <dl className="space-y-4 p-6">
              <Field label="Source">{lead.source ?? 'Direct'}</Field>
              {lead.utm && Object.keys(lead.utm as object).length > 0 && (
                <Field label="UTM">
                  <span className="block space-y-0.5 font-mono text-[0.75rem]">
                    {Object.entries(lead.utm as Record<string, string>).map(([k, v]) => (
                      <span key={k} className="block">
                        {k}={v}
                      </span>
                    ))}
                  </span>
                </Field>
              )}
              <Field label="IP hash">
                <span className="font-mono text-[0.75rem] text-muted">{lead.ipHash ? `${lead.ipHash.slice(0, 12)}…` : 'Not recorded'}</span>
              </Field>
              <Field label="Browser">
                <span className="line-clamp-2 text-[0.8125rem] text-muted">{lead.userAgent ?? 'Not recorded'}</span>
              </Field>
              <Field label="Spam score">
                <span className={lead.spamScore >= 40 ? 'text-accent' : ''}>{lead.spamScore} / 100</span>
              </Field>
              <Field label="Created">{dateFormatter.format(lead.createdAt)}</Field>
              <Field label="Updated">{dateFormatter.format(lead.updatedAt)}</Field>
              <Field label="Retention until">
                {lead.retentionExpiresAt ? dateOnlyFormatter.format(lead.retentionExpiresAt) : 'Not set'}
              </Field>
            </dl>
          </Panel>

          {history.length > 0 && (
            <Panel>
              <PanelHeader title="Previous contact" description={`${history.length} other submission${history.length === 1 ? '' : 's'} from this email.`} />
              <ul className="divide-y divide-line">
                {history.map((h) => (
                  <li key={h.id} className="px-6 py-3">
                    <Link href={`/admin/leads/${h.id}`} className="flex items-center justify-between gap-2 text-[0.8125rem] hover:text-accent">
                      <span>{KIND_LABELS[h.kind]}</span>
                      <span className="text-muted-2">{dateOnlyFormatter.format(h.createdAt)}</span>
                    </Link>
                    <StatusBadge status={h.status} className="mt-1.5" />
                  </li>
                ))}
              </ul>
            </Panel>
          )}
        </div>
      </div>
    </div>
  );
}
