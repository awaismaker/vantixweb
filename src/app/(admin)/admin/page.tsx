import type { Metadata } from 'next';
import Link from 'next/link';
import { Inbox, UserCheck, Trophy, XCircle, Percent, Clock, Wallet, TrendingUp } from 'lucide-react';
import { requirePermission } from '@/server/auth/rbac';
import { can } from '@/lib/permissions';
import { ROLE_DESCRIPTIONS, ROLE_LABELS } from '@/lib/permissions';
import { STATUS_LABELS } from '@/lib/leads';
import { Panel, PanelHeader } from '@/components/admin/Panel';
import { StatCard } from '@/components/admin/dashboard/StatCard';
import { KpiGrid } from '@/components/admin/dashboard/KpiGrid';
import { LeadsOverTimeChart } from '@/components/admin/dashboard/LeadsOverTimeChart';
import { DistributionBars } from '@/components/admin/dashboard/DistributionBars';
import { RecentActivity } from '@/components/admin/dashboard/RecentActivity';
import { WelcomeHeader } from '@/components/admin/dashboard/WelcomeHeader';
import { getDashboardStats, getLeadsOverTime, getLeadSourceBreakdown, getRecentActivity } from '@/server/services/lead-search.service';

export const metadata: Metadata = { title: 'Dashboard' };
export const dynamic = 'force-dynamic';

const currencyFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
  notation: 'compact',
});

/** Computed from the server's clock — see WelcomeHeader's doc comment for why. */
function greetingForHour(hour: number): string {
  if (hour < 5) return 'Working late';
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  if (hour < 21) return 'Good evening';
  return 'Working late';
}

export default async function AdminDashboardPage() {
  const session = await requirePermission('admin:access', '/admin');
  const { user } = session;
  const firstName = user.name?.split(' ')[0] ?? null;

  const [stats, leadsOverTime, sources, activity] = await Promise.all([
    getDashboardStats(),
    getLeadsOverTime(30),
    getLeadSourceBreakdown(),
    getRecentActivity(10),
  ]);

  const statusItems = (Object.keys(STATUS_LABELS) as (keyof typeof STATUS_LABELS)[])
    .filter((s) => stats.byStatus[s] > 0)
    .map((s) => ({ label: STATUS_LABELS[s], count: stats.byStatus[s] }));

  // The only metric with a genuine daily history to draw a sparkline from.
  // Every other KPI is a point-in-time snapshot — see StatCard's doc comment
  // on why the rest deliberately render without one rather than a fabricated
  // trend line.
  const newLeadsTrend = leadsOverTime.map((d) => d.count);

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <WelcomeHeader
        greeting={greetingForHour(new Date().getHours())}
        firstName={firstName}
        newToday={stats.newToday}
        newThisWeek={stats.newThisWeek}
        conversionRate={stats.conversionRate}
        canExport={can(session, 'leads:export')}
      />

      <KpiGrid>
        <StatCard
          label="New leads"
          value={stats.byStatus.NEW}
          hint={`${stats.newToday} today · ${stats.newThisWeek} this week`}
          icon={Inbox}
          accent
          trend={newLeadsTrend}
        />
        <StatCard label="Qualified" value={stats.byStatus.QUALIFIED} icon={UserCheck} />
        <StatCard label="Won" value={stats.byStatus.WON} icon={Trophy} />
        <StatCard label="Lost" value={stats.byStatus.LOST} icon={XCircle} />
        <StatCard label="Conversion rate" value={`${stats.conversionRate}%`} hint="Won ÷ (Won + Lost)" icon={Percent} />
        <StatCard
          label="Avg. response time"
          value={stats.avgResponseMinutes !== null ? formatMinutes(stats.avgResponseMinutes) : '—'}
          hint="Time to first status change"
          icon={Clock}
        />
        <StatCard label="Pipeline value" value={currencyFormatter.format(stats.pipelineValueEstimate)} hint="Estimated, open leads" icon={Wallet} />
        <StatCard label="Won this month" value={currencyFormatter.format(stats.wonValueThisMonthEstimate)} hint="Estimated" icon={TrendingUp} />
      </KpiGrid>

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <Panel>
          <PanelHeader title="Leads over time" description="Last 30 days." />
          <div className="p-6">
            <LeadsOverTimeChart data={leadsOverTime} />
          </div>
        </Panel>

        <Panel>
          <PanelHeader title="Status distribution" />
          <div className="p-6">
            <DistributionBars items={statusItems} />
          </div>
        </Panel>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_1.4fr]">
        <Panel>
          <PanelHeader title="Lead source" />
          <div className="p-6">
            <DistributionBars items={sources.map((s) => ({ label: s.source, count: s.count }))} colorClassName="bg-sky-400" />
          </div>
        </Panel>

        <Panel>
          <PanelHeader
            title="Recent activity"
            action={
              <Link href="/admin/leads" className="text-[0.8125rem] text-accent hover:underline">
                View all leads
              </Link>
            }
          />
          <RecentActivity events={activity} />
        </Panel>
      </div>

      <Panel>
        <PanelHeader title="Your access" description={ROLE_DESCRIPTIONS[user.role]} />
        <dl className="grid gap-px bg-line sm:grid-cols-3">
          {[
            ['Role', ROLE_LABELS[user.role]],
            ['Status', user.isActive ? 'Active' : 'Disabled'],
            ['Session', 'Database-backed'],
          ].map(([label, value]) => (
            <div key={label} className="bg-ink-2/80 px-6 py-5">
              <dt className="text-[0.625rem] uppercase tracking-[0.18em] text-muted-2">{label}</dt>
              <dd className="mt-2 text-[0.9375rem] font-medium text-bone">{value}</dd>
            </div>
          ))}
        </dl>
      </Panel>
    </div>
  );
}

function formatMinutes(minutes: number): string {
  if (minutes < 60) return `${minutes}m`;
  if (minutes < 1440) return `${Math.round(minutes / 60)}h`;
  return `${Math.round(minutes / 1440)}d`;
}
