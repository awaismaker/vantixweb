'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { AnimatePresence } from 'framer-motion';
import {
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  ClipboardList,
  Inbox,
  RefreshCw,
  Rocket,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import {
  EMPTY_ORDER_STATS,
  ORDER_STATUSES,
  ORDER_STATUS_LABELS,
  isOrderToday,
  type OrderStats,
  type OrderStatus,
  type ProjectOrder,
} from '@/lib/orders';
import { cn } from '@/lib/utils';
import { EmptyState } from '@/components/admin/ui/EmptyState';
import { SkeletonStatCard, SkeletonTable } from '@/components/admin/ui/Skeleton';
import { OrderDrawer, type OrderMutationResult, type OrderUpdatePatch } from './OrderDrawer';
import { OrderStatusBadge } from './OrderStatusBadge';

type StatusFilter = 'ALL' | 'TODAY' | OrderStatus;

const dateFormatter = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

type ListPayload = {
  orders?: ProjectOrder[];
  stats?: OrderStats;
  error?: string;
};

export function OrdersManager({ canDelete }: { canDelete: boolean }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedOrderId = searchParams.get('order')?.trim().toUpperCase() || null;

  const [orders, setOrders] = useState<ProjectOrder[] | null>(null);
  const [stats, setStats] = useState<OrderStats>(EMPTY_ORDER_STATS);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [refreshToken, setRefreshToken] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const handle = window.setTimeout(() => setDebouncedSearch(search.trim()), 350);
    return () => window.clearTimeout(handle);
  }, [search]);

  useEffect(() => {
    // Notification clicks land on /admin/orders?order=VX-####. Clear any
    // narrowing filters so the requested order is guaranteed to be in the
    // fetched list, then open its drawer.
    if (!requestedOrderId) return;
    setStatusFilter('ALL');
    setSearch('');
    setSelectedId(requestedOrderId);
  }, [requestedOrderId]);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    async function load() {
      setLoading(true);
      setError(null);
      const params = new URLSearchParams();
      if (statusFilter === 'TODAY') params.set('today', '1');
      else if (statusFilter !== 'ALL') params.set('status', statusFilter);
      if (debouncedSearch) params.set('q', debouncedSearch);
      // The server needs the admin's offset to build the local-day window.
      params.set('tzOffset', String(new Date().getTimezoneOffset()));

      try {
        const response = await fetch(`/api/orders?${params.toString()}`, {
          cache: 'no-store',
          signal: controller.signal,
        });
        const payload = (await response.json().catch(() => null)) as ListPayload | null;
        if (!response.ok) throw new Error(payload?.error ?? 'Could not load orders.');
        if (!active) return;
        setOrders(payload?.orders ?? []);
        setStats(payload?.stats ?? EMPTY_ORDER_STATS);
      } catch (caught) {
        if (!active || (caught instanceof DOMException && caught.name === 'AbortError')) return;
        setError(caught instanceof Error ? caught.message : 'Could not load orders.');
      } finally {
        if (active) setLoading(false);
      }
    }

    void load();
    return () => {
      active = false;
      controller.abort();
    };
  }, [statusFilter, debouncedSearch, refreshToken]);

  useEffect(() => {
    if (!toast) return;
    const handle = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(handle);
  }, [toast]);

  const selected = useMemo(
    () => (orders ?? []).find((order) => order.id === selectedId) ?? null,
    [orders, selectedId],
  );

  const closeDrawer = useCallback(() => {
    setSelectedId(null);
    if (requestedOrderId) {
      router.replace('/admin/orders', { scroll: false });
    }
  }, [requestedOrderId, router]);

  const updateOrder = useCallback(
    async (id: string, patch: OrderUpdatePatch): Promise<OrderMutationResult> => {
      try {
        const response = await fetch(
          `/api/orders/${encodeURIComponent(id)}?tzOffset=${new Date().getTimezoneOffset()}`,
          {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(patch),
          },
        );
        const payload = (await response.json().catch(() => null)) as
          | { order?: ProjectOrder; stats?: OrderStats; error?: string }
          | null;
        if (!response.ok || !payload?.order) {
          return { ok: false, error: payload?.error ?? 'Could not update the order.' };
        }

        setOrders((prev) =>
          prev ? prev.map((order) => (order.id === id ? payload.order! : order)) : prev,
        );
        if (payload.stats) setStats(payload.stats);
        setToast(patch.adminNotes !== undefined ? 'Notes saved.' : 'Order status updated.');
        return { ok: true };
      } catch {
        return { ok: false, error: 'Network error. Please try again.' };
      }
    },
    [],
  );

  const deleteOrder = useCallback(async (id: string): Promise<OrderMutationResult> => {
    try {
      const response = await fetch(
        `/api/orders/${encodeURIComponent(id)}?tzOffset=${new Date().getTimezoneOffset()}`,
        { method: 'DELETE' },
      );
      const payload = (await response.json().catch(() => null)) as
        | { stats?: OrderStats; error?: string }
        | null;
      if (!response.ok) return { ok: false, error: payload?.error ?? 'Could not delete the order.' };

      setOrders((prev) => (prev ? prev.filter((order) => order.id !== id) : prev));
      if (payload?.stats) setStats(payload.stats);
      setSelectedId(null);
      setToast(`${id} deleted.`);
      return { ok: true };
    } catch {
      return { ok: false, error: 'Network error. Please try again.' };
    }
  }, []);

  const counts: Record<StatusFilter, number> = {
    ALL: stats.total,
    TODAY: stats.today,
    NEW: stats.new,
    REVIEWING: stats.reviewing,
    IN_PROGRESS: stats.inProgress,
    COMPLETED: stats.completed,
    CANCELLED: stats.cancelled,
  };

  const filtersActive = statusFilter !== 'ALL' || search.trim().length > 0;

  return (
    <div className="space-y-5">
      {/* KPI summary ------------------------------------------------------- */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {orders === null && loading ? (
          Array.from({ length: 5 }).map((_, index) => <SkeletonStatCard key={index} />)
        ) : (
          <>
            <KpiCard
              label="Today"
              value={stats.today}
              hint="Orders submitted today"
              icon={CalendarDays}
              accent
            />
            <KpiCard
              label="Total orders"
              value={stats.total}
              hint={`${stats.cancelled} cancelled`}
              icon={ClipboardList}
            />
            <KpiCard
              label="New / pending"
              value={stats.new + stats.reviewing}
              hint={`${stats.new} new · ${stats.reviewing} reviewing`}
              icon={Sparkles}
            />
            <KpiCard label="Active projects" value={stats.inProgress} hint="Currently in progress" icon={Rocket} />
            <KpiCard label="Completed" value={stats.completed} hint="Delivered projects" icon={CheckCircle2} />
          </>
        )}
      </div>

      {/* Toolbar ----------------------------------------------------------- */}
      <div className="space-y-3 rounded-2xl border border-line bg-white/[0.015] p-3.5 sm:p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative min-w-0 flex-1">
            <Search
              aria-hidden
              className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-2"
            />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search name, email, company or VX-1001…"
              aria-label="Search orders"
              className="h-10 w-full rounded-lg border border-line bg-white/[0.025] pl-9 pr-9 text-[0.8125rem] text-bone placeholder:text-muted-2 transition-colors hover:border-line-2 focus:border-accent/60 focus:bg-white/[0.045] focus:outline-none"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="Clear search"
                className="grid size-7 place-items-center rounded-md text-muted-2 transition-colors hover:bg-white/[0.05] hover:text-bone absolute right-1.5 top-1/2 -translate-y-1/2"
              >
                <X aria-hidden className="size-3.5" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setRefreshToken((token) => token + 1)}
            disabled={loading}
            className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-lg border border-line bg-white/[0.02] px-3.5 text-[0.8125rem] text-muted transition-colors hover:border-line-2 hover:text-bone disabled:opacity-50"
          >
            <RefreshCw aria-hidden className={cn('size-3.5', loading && 'animate-spin')} />
            Refresh
          </button>
        </div>

        <div className="-mx-1 flex items-center gap-1.5 overflow-x-auto px-1 pb-1">
          {(['ALL', 'TODAY', ...ORDER_STATUSES] as StatusFilter[]).map((status) => {
            const active = statusFilter === status;
            return (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                aria-pressed={active}
                className={cn(
                  'inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-[0.75rem] font-medium transition-colors',
                  active
                    ? 'border-accent/50 bg-accent/12 text-bone'
                    : 'border-line bg-white/[0.015] text-muted hover:border-line-2 hover:text-bone',
                )}
              >
                {status === 'TODAY' && <CalendarDays aria-hidden className="size-3" />}
                {status === 'ALL' ? 'All' : status === 'TODAY' ? 'Today' : ORDER_STATUS_LABELS[status]}
                <span
                  className={cn(
                    'rounded-full px-1.5 py-0.5 text-[0.625rem] leading-none tabular-nums',
                    active ? 'bg-accent/20 text-accent' : 'bg-white/[0.05] text-muted-2',
                  )}
                >
                  {counts[status]}
                </span>
              </button>
            );
          })}

          {filtersActive && (
            <button
              type="button"
              onClick={() => {
                setStatusFilter('ALL');
                setSearch('');
              }}
              className="ml-auto inline-flex h-8 shrink-0 items-center gap-1 rounded-full px-2 text-[0.75rem] text-muted-2 transition-colors hover:text-bone"
            >
              <X aria-hidden className="size-3" />
              Clear
            </button>
          )}
        </div>
      </div>

      {loading && orders !== null && (
        <div className="h-0.5 w-full overflow-hidden rounded-full bg-line">
          <div className="h-full w-1/3 animate-pulse rounded-full bg-accent" />
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-400/25 bg-rose-400/[0.06] px-4 py-3 text-[0.8125rem] text-rose-200"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setRefreshToken((token) => token + 1)}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-rose-400/30 px-3 text-[0.75rem] text-rose-200 transition-colors hover:bg-rose-400/10"
          >
            <RefreshCw aria-hidden className="size-3.5" />
            Retry
          </button>
        </div>
      )}

      {/* List -------------------------------------------------------------- */}
      {orders === null && loading ? (
        <SkeletonTable rows={7} />
      ) : orders && orders.length === 0 ? (
        <div className="rounded-2xl border border-line bg-white/[0.015]">
          <EmptyState
            icon={Inbox}
            title={filtersActive ? 'No orders match these filters' : 'No project orders yet'}
            description={
              filtersActive
                ? 'Try a different status or clear the search to see every order.'
                : 'New submissions from the public start-project form will appear here.'
            }
            action={
              filtersActive ? (
                <button
                  type="button"
                  onClick={() => {
                    setStatusFilter('ALL');
                    setSearch('');
                  }}
                  className="text-[0.8125rem] text-accent underline decoration-line-2 underline-offset-4 hover:decoration-accent"
                >
                  Clear filters
                </button>
              ) : undefined
            }
          />
        </div>
      ) : (
        <>
          {/* Desktop table */}
          <div className="hidden overflow-hidden rounded-2xl border border-line md:block">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[70rem] border-collapse text-left text-[0.8125rem]">
                <thead>
                  <tr className="border-b border-line bg-white/[0.02] text-[0.6875rem] uppercase tracking-[0.08em] text-muted-2">
                    <th className="px-4 py-3 font-medium">Order</th>
                    <th className="px-3 py-3 font-medium">Client</th>
                    <th className="px-3 py-3 font-medium">Service</th>
                    <th className="px-3 py-3 font-medium">Plan</th>
                    <th className="px-3 py-3 font-medium">Duration</th>
                    <th className="px-3 py-3 font-medium">Domain</th>
                    <th className="px-3 py-3 font-medium">Timeline</th>
                    <th className="px-3 py-3 font-medium">Submitted</th>
                    <th className="px-3 py-3 font-medium">Status</th>
                    <th className="w-10 px-2 py-3" aria-label="Open" />
                  </tr>
                </thead>
                <tbody>
                  {orders?.map((order) => (
                    <tr
                      key={order.id}
                      tabIndex={0}
                      onClick={() => setSelectedId(order.id)}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' || event.key === ' ') {
                          event.preventDefault();
                          setSelectedId(order.id);
                        }
                      }}
                      className="cursor-pointer border-b border-line/60 transition-colors duration-150 last:border-0 hover:bg-white/[0.035] focus-visible:bg-white/[0.035] focus-visible:outline-none"
                    >
                      <td className="whitespace-nowrap px-4 py-3.5 font-medium text-bone tabular-nums">{order.id}</td>
                      <td className="max-w-[16rem] px-3 py-3.5">
                        <span className="block truncate font-medium text-bone">{order.clientName}</span>
                        <span className="mt-0.5 block truncate text-[0.75rem] text-muted">
                          {order.companyName ? `${order.companyName} · ` : ''}
                          {order.clientEmail}
                        </span>
                      </td>
                      <td className="max-w-[11rem] truncate px-3 py-3.5 text-muted">{order.serviceType}</td>
                      <td className="whitespace-nowrap px-3 py-3.5 text-bone">{order.plan ?? order.budgetRange ?? '—'}</td>
                      <td className="whitespace-nowrap px-3 py-3.5 text-muted">{order.planDuration ?? '—'}</td>
                      <td className="whitespace-nowrap px-3 py-3.5 text-muted">{order.domainDuration ?? '—'}</td>
                      <td className="whitespace-nowrap px-3 py-3.5 text-muted">{order.timeline}</td>
                      <td className="whitespace-nowrap px-3 py-3.5 text-muted-2 tnum">
                        <span className="inline-flex items-center gap-1.5">
                          {dateFormatter.format(new Date(order.createdAt))}
                          {isOrderToday(order.createdAt) && <TodayBadge />}
                        </span>
                      </td>
                      <td className="px-3 py-3.5">
                        <OrderStatusBadge status={order.status} />
                      </td>
                      <td className="px-2 py-3.5 text-muted-2">
                        <ChevronRight aria-hidden className="size-4" />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile cards */}
          <ul className="space-y-2.5 md:hidden">
            {orders?.map((order) => (
              <li key={order.id}>
                <button
                  type="button"
                  onClick={() => setSelectedId(order.id)}
                  className="w-full rounded-2xl border border-line bg-white/[0.02] p-4 text-left transition-colors hover:border-line-2 hover:bg-white/[0.035]"
                >
                  <span className="flex items-start justify-between gap-3">
                    <span>
                      <span className="block font-display text-[0.9375rem] font-semibold text-bone tabular-nums">
                        {order.id}
                      </span>
                      <span className="mt-0.5 flex items-center gap-1.5 text-[0.8125rem] text-muted">
                        {dateFormatter.format(new Date(order.createdAt))}
                        {isOrderToday(order.createdAt) && <TodayBadge />}
                      </span>
                    </span>
                    <OrderStatusBadge status={order.status} />
                  </span>
                  <span className="mt-3 block text-[0.875rem] font-medium text-bone">
                    {order.clientName}
                    {order.companyName ? <span className="font-normal text-muted"> · {order.companyName}</span> : null}
                  </span>
                  <span className="mt-1 block text-[0.8125rem] text-muted">{order.serviceType}</span>
                  <span className="mt-3 flex items-center justify-between gap-3 border-t border-line pt-3 text-[0.75rem] text-muted-2">
                    <span>
                      {order.plan ?? order.budgetRange ?? '—'}
                      {order.planDuration ? ` · ${order.planDuration} hosting` : ''}
                      {order.domainDuration ? ` · ${order.domainDuration} domain` : ''} · {order.timeline}
                    </span>
                    <ChevronRight aria-hidden className="size-4 shrink-0" />
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}

      <AnimatePresence>
        {selected && (
          <OrderDrawer
            key={selected.id}
            order={selected}
            canDelete={canDelete}
            onClose={closeDrawer}
            onUpdate={updateOrder}
            onDelete={deleteOrder}
          />
        )}
      </AnimatePresence>

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-1/2 z-[100] -translate-x-1/2 rounded-full border border-emerald-400/25 bg-ink-3/95 px-4 py-2.5 text-[0.8125rem] text-emerald-200 shadow-[0_20px_50px_-20px_rgba(0,0,0,0.9)] backdrop-blur-md"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

function TodayBadge() {
  return (
    <span className="inline-flex items-center rounded-full border border-accent/35 bg-accent/10 px-1.5 py-0.5 text-[0.5625rem] font-semibold uppercase leading-none tracking-[0.1em] text-accent">
      Today
    </span>
  );
}

function KpiCard({
  label,
  value,
  hint,
  icon: Icon,
  accent = false,
}: {
  label: string;
  value: number;
  hint: string;
  icon: LucideIcon;
  accent?: boolean;
}) {
  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-2xl border p-4 sm:p-5',
        accent
          ? 'border-accent/25 bg-[linear-gradient(160deg,rgba(254,119,67,0.10),rgba(255,255,255,0.015))]'
          : 'border-line bg-[linear-gradient(160deg,rgba(255,255,255,0.04),rgba(255,255,255,0.012))]',
      )}
    >
      {accent && (
        <span
          aria-hidden
          className="pointer-events-none absolute -right-8 -top-8 size-24 rounded-full bg-accent/20 blur-2xl"
        />
      )}
      <div className="flex items-start justify-between gap-3">
        <p className="text-[0.6875rem] font-medium uppercase tracking-[0.14em] text-muted-2">{label}</p>
        <span
          className={cn(
            'grid size-8 shrink-0 place-items-center rounded-lg border',
            accent ? 'border-accent/30 bg-accent/12 text-accent' : 'border-line bg-white/[0.03] text-muted',
          )}
        >
          <Icon aria-hidden className="size-4" />
        </span>
      </div>
      <p className="mt-3 font-display text-[1.875rem] font-semibold leading-none tracking-[-0.04em] text-bone tabular-nums">
        {value}
      </p>
      <p className="mt-2 text-[0.75rem] text-muted-2">{hint}</p>
    </div>
  );
}
