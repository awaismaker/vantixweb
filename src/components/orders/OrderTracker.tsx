'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  AlertTriangle,
  Check,
  Clock3,
  Loader2,
  Package,
  RefreshCw,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import {
  ORDER_STATUS_LABELS,
  ORDER_STATUS_STYLES,
  type OrderStatus,
  type PublicOrder,
} from '@/lib/orders';
import {
  ACTIVE_ORDER_STATUSES,
  OPEN_TRACKER_EVENT,
  ORDER_ID_PATTERN,
  ORDER_STATUS_MESSAGES,
  TRACKED_ORDERS_EVENT,
  TRACKER_POLL_MS,
  addTrackedOrderId,
  getTrackedOrderIds,
  normaliseOrderId,
  removeTrackedOrderId,
} from '@/lib/order-tracking';
import { cn } from '@/lib/utils';

const submittedFormatter = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeStyle: 'short' });
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const PROGRESS_STEPS = ['Order Received', 'Reviewing', 'In Progress', 'Completed'] as const;
const PROGRESS_INDEX: Record<Exclude<OrderStatus, 'CANCELLED'>, number> = {
  NEW: 0,
  REVIEWING: 1,
  IN_PROGRESS: 2,
  COMPLETED: 3,
};

type TrackResponse = {
  ok?: boolean;
  orders?: PublicOrder[];
  error?: string;
};

/**
 * Navbar order pill + slide-over tracker.
 *
 * Mounted once in the public `Navbar`. The trigger sits next to the logo on
 * desktop and mobile; the drawer is portalled to `document.body` so the
 * navbar's backdrop-filter never becomes the containing block for the fixed
 * overlay.
 */
export function OrderTracker() {
  const [mounted, setMounted] = useState(false);
  const [ids, setIds] = useState<string[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [orders, setOrders] = useState<PublicOrder[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [open, setOpen] = useState(false);

  // Lookup form state
  const [lookupId, setLookupId] = useState('');
  const [lookupEmail, setLookupEmail] = useState('');
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupNotice, setLookupNotice] = useState<string | null>(null);

  const closeRef = useRef<HTMLButtonElement>(null);
  const reduce = useReducedMotion();
  const idsKey = ids.join(',');

  useEffect(() => {
    setMounted(true);
    setIds(getTrackedOrderIds());
    setHydrated(true);

    const onIdsChanged = (event: Event) => {
      const detail = (event as CustomEvent<{ ids?: string[] }>).detail;
      setIds(Array.isArray(detail?.ids) ? detail.ids : getTrackedOrderIds());
    };
    const onOpen = () => setOpen(true);

    window.addEventListener(TRACKED_ORDERS_EVENT, onIdsChanged);
    window.addEventListener(OPEN_TRACKER_EVENT, onOpen);
    return () => {
      window.removeEventListener(TRACKED_ORDERS_EVENT, onIdsChanged);
      window.removeEventListener(OPEN_TRACKER_EVENT, onOpen);
    };
  }, []);

  const fetchTracked = useCallback(
    async (list: string[], options: { silent?: boolean; signal?: AbortSignal } = {}) => {
      if (list.length === 0) {
        setOrders([]);
        setLoaded(true);
        setError(null);
        setLastUpdated(new Date());
        return;
      }
      if (!options.silent) setLoading(true);
      try {
        const response = await fetch(`/api/orders/track?ids=${encodeURIComponent(list.join(','))}`, {
          cache: 'no-store',
          signal: options.signal,
        });
        const payload = (await response.json().catch(() => null)) as TrackResponse | null;
        if (!response.ok || !payload?.ok) {
          throw new Error(payload?.error ?? 'Could not refresh your orders.');
        }
        if (options.signal?.aborted) return;
        setOrders(payload.orders ?? []);
        setError(null);
        setLastUpdated(new Date());
      } catch (caught) {
        if (options.signal?.aborted) return;
        if (caught instanceof DOMException && caught.name === 'AbortError') return;
        setError(caught instanceof Error ? caught.message : 'Could not refresh your orders.');
      } finally {
        if (!options.signal?.aborted) {
          setLoading(false);
          setLoaded(true);
        }
      }
    },
    [],
  );

  // Fetch whenever the tracked list changes, and keep polling while any ids exist.
  useEffect(() => {
    if (!hydrated) return;
    const list = idsKey ? idsKey.split(',') : [];
    const controller = new AbortController();
    void fetchTracked(list, { signal: controller.signal });

    if (list.length === 0) return () => controller.abort();

    const interval = window.setInterval(() => {
      void fetchTracked(list, { silent: true });
    }, TRACKER_POLL_MS);

    const onVisibility = () => {
      if (document.visibilityState === 'visible') void fetchTracked(list, { silent: true });
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      controller.abort();
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [hydrated, idsKey, fetchTracked]);

  // Drawer keyboard + scroll locking.
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  const hasActiveOrder = useMemo(
    () => orders.some((order) => ACTIVE_ORDER_STATUSES.includes(order.status)),
    [orders],
  );

  const badgeCount = loaded ? orders.length : ids.length;
  const hasOrders = badgeCount > 0;

  async function handleRefresh() {
    await fetchTracked(ids, { silent: orders.length > 0 });
  }

  async function handleLookup(event: React.FormEvent) {
    event.preventDefault();
    setLookupError(null);
    setLookupNotice(null);

    const id = normaliseOrderId(lookupId);
    const email = lookupEmail.trim();
    if (!ORDER_ID_PATTERN.test(id)) {
      setLookupError('Enter a valid order ID like VX-1006.');
      return;
    }
    if (!EMAIL_PATTERN.test(email)) {
      setLookupError('Enter the email address used when the order was placed.');
      return;
    }

    setLookupLoading(true);
    try {
      const response = await fetch(
        `/api/orders/track?id=${encodeURIComponent(id)}&email=${encodeURIComponent(email)}`,
        { cache: 'no-store' },
      );
      const payload = (await response.json().catch(() => null)) as TrackResponse | null;
      if (!response.ok || !payload?.ok) {
        throw new Error(payload?.error ?? 'Could not look up that order.');
      }
      const found = payload.orders ?? [];
      if (found.length === 0) {
        setLookupError('No order matches that ID and email. Check both and try again.');
        return;
      }

      const order = found[0];
      setOrders((prev) => {
        const rest = prev.filter((item) => item.id !== order.id);
        return [order, ...rest];
      });
      addTrackedOrderId(order.id);
      setLookupId('');
      setLookupEmail('');
      setLookupNotice(`Order ${order.id} added to your tracker.`);
      setLoaded(true);
      setLastUpdated(new Date());
    } catch (caught) {
      setLookupError(caught instanceof Error ? caught.message : 'Could not look up that order.');
    } finally {
      setLookupLoading(false);
    }
  }

  function handleForget(id: string) {
    removeTrackedOrderId(id);
    setOrders((prev) => prev.filter((order) => order.id !== id));
  }

  const drawer = mounted
    ? createPortal(
        <AnimatePresence>
          {open && (
            <motion.div
              key="order-tracker"
              className="fixed inset-0 z-[120]"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: reduce ? 0 : 0.2 }}
            >
              <button
                type="button"
                aria-label="Close order tracker"
                onClick={() => setOpen(false)}
                className="absolute inset-0 h-full w-full cursor-default bg-ink/72 backdrop-blur-sm"
              />

              <motion.aside
                role="dialog"
                aria-modal="true"
                aria-labelledby="order-tracker-title"
                initial={reduce ? undefined : { x: '100%' }}
                animate={{ x: 0 }}
                exit={reduce ? undefined : { x: '100%' }}
                transition={{ duration: reduce ? 0 : 0.34, ease: [0.16, 1, 0.3, 1] }}
                className="absolute inset-y-0 right-0 flex w-full max-w-lg flex-col border-l border-line bg-ink-2 shadow-[-32px_0_80px_-24px_rgba(0,0,0,0.9)]"
              >
                <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-5 sm:px-6">
                  <div className="min-w-0">
                    <p className="text-[0.625rem] font-medium uppercase tracking-[0.2em] text-accent">
                      VantixWeb live tracker
                    </p>
                    <h2
                      id="order-tracker-title"
                      className="mt-1 font-display text-[1.625rem] font-semibold tracking-[-0.035em] text-sheen"
                    >
                      Your orders
                    </h2>
                    <p className="mt-1 text-[0.75rem] text-muted-2">
                      {hasActiveOrder
                        ? `Auto-updates every ${Math.round(TRACKER_POLL_MS / 1000)}s while open · status is live`
                        : `Auto-updates every ${Math.round(TRACKER_POLL_MS / 1000)}s · status is live`}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={handleRefresh}
                      disabled={loading || ids.length === 0}
                      aria-label="Refresh order statuses"
                      className="grid size-9 place-items-center rounded-lg border border-line text-muted transition-colors hover:border-accent/40 hover:text-bone disabled:opacity-40"
                    >
                      <RefreshCw aria-hidden className={cn('size-4', loading && 'animate-spin')} />
                    </button>
                    <button
                      ref={closeRef}
                      type="button"
                      onClick={() => setOpen(false)}
                      aria-label="Close order tracker"
                      className="grid size-9 place-items-center rounded-lg border border-line text-muted transition-colors hover:border-line-2 hover:text-bone"
                    >
                      <X aria-hidden className="size-4" />
                    </button>
                  </div>
                </div>

                <div className="min-h-0 flex-1 overflow-y-auto">
                  <div className="space-y-5 px-5 py-6 sm:px-6">
                    {error && (
                      <div
                        role="alert"
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-400/25 bg-rose-400/[0.07] px-4 py-3 text-[0.8125rem] text-rose-200"
                      >
                        <span>{error}</span>
                        <button
                          type="button"
                          onClick={handleRefresh}
                          className="inline-flex h-7 items-center gap-1.5 rounded-full border border-rose-400/30 px-3 text-[0.75rem] text-rose-200 hover:bg-rose-400/10"
                        >
                          <RefreshCw aria-hidden className="size-3" />
                          Retry
                        </button>
                      </div>
                    )}

                    {!loaded && loading ? (
                      <div className="space-y-3">
                        {[0, 1].map((i) => (
                          <div
                            key={i}
                            className="h-40 animate-pulse rounded-2xl border border-line bg-white/[0.02]"
                          />
                        ))}
                      </div>
                    ) : orders.length > 0 ? (
                      <div className="space-y-4">
                        {orders.map((order) => (
                          <CustomerOrderCard key={order.id} order={order} onForget={handleForget} />
                        ))}
                      </div>
                    ) : (
                      <div className="rounded-2xl border border-line bg-white/[0.02] px-5 py-8 text-center">
                        <span className="mx-auto grid size-11 place-items-center rounded-full border border-line bg-ink/60 text-accent">
                          <Package aria-hidden className="size-5" />
                        </span>
                        <p className="mt-4 font-display text-[1.0625rem] font-semibold tracking-[-0.02em] text-bone">
                          No tracked orders on this device yet
                        </p>
                        <p className="mx-auto mt-1.5 max-w-sm text-[0.8125rem] leading-relaxed text-muted">
                          Orders placed on this browser appear here automatically. Opening VantixWeb on another
                          device? Look up your order with its reference and email below.
                        </p>
                      </div>
                    )}

                    {ids.length > 0 && loaded && lastUpdated && (
                      <p className="text-center text-[0.6875rem] text-muted-2">
                        Last checked {submittedFormatter.format(lastUpdated)}
                      </p>
                    )}

                    {/* Lookup ------------------------------------------------- */}
                    <section
                      aria-labelledby="order-lookup-heading"
                      className="rounded-2xl border border-line bg-white/[0.015] p-4 sm:p-5"
                    >
                      <div className="flex items-center gap-2">
                        <Search aria-hidden className="size-3.5 text-accent" />
                        <h3
                          id="order-lookup-heading"
                          className="text-[0.6875rem] font-medium uppercase tracking-[0.16em] text-muted-2"
                        >
                          Track an order
                        </h3>
                      </div>
                      <p className="mt-1.5 text-[0.8125rem] leading-relaxed text-muted">
                        Enter your order reference and the email you used to place it.
                      </p>

                      <form onSubmit={handleLookup} noValidate className="mt-4 space-y-3">
                        <div>
                          <label htmlFor="track-order-id" className="text-[0.75rem] font-medium text-bone">
                            Order ID
                          </label>
                          <input
                            id="track-order-id"
                            value={lookupId}
                            onChange={(event) => {
                              setLookupId(event.target.value);
                              setLookupError(null);
                              setLookupNotice(null);
                            }}
                            placeholder="VX-1006"
                            autoComplete="off"
                            spellCheck={false}
                            className="mt-1.5 h-10 w-full rounded-lg border border-line bg-white/[0.025] px-3 text-[0.8125rem] uppercase text-bone placeholder:normal-case placeholder:text-muted-2 transition-colors hover:border-line-2 focus:border-accent/60 focus:bg-white/[0.045] focus:outline-none"
                          />
                        </div>
                        <div>
                          <label htmlFor="track-order-email" className="text-[0.75rem] font-medium text-bone">
                            Email
                          </label>
                          <input
                            id="track-order-email"
                            type="email"
                            value={lookupEmail}
                            onChange={(event) => {
                              setLookupEmail(event.target.value);
                              setLookupError(null);
                              setLookupNotice(null);
                            }}
                            placeholder="you@company.com"
                            autoComplete="email"
                            className="mt-1.5 h-10 w-full rounded-lg border border-line bg-white/[0.025] px-3 text-[0.8125rem] text-bone placeholder:text-muted-2 transition-colors hover:border-line-2 focus:border-accent/60 focus:bg-white/[0.045] focus:outline-none"
                          />
                        </div>

                        {lookupError && (
                          <p role="alert" className="text-[0.75rem] leading-relaxed text-rose-300">
                            {lookupError}
                          </p>
                        )}
                        {lookupNotice && (
                          <p role="status" className="text-[0.75rem] leading-relaxed text-emerald-300">
                            {lookupNotice}
                          </p>
                        )}

                        <button
                          type="submit"
                          disabled={lookupLoading}
                          className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-accent px-4 text-[0.8125rem] font-semibold text-ink transition-colors hover:bg-accent/90 disabled:opacity-60"
                        >
                          {lookupLoading ? (
                            <Loader2 aria-hidden className="size-3.5 animate-spin" />
                          ) : (
                            <Search aria-hidden className="size-3.5" />
                          )}
                          {lookupLoading ? 'Looking up…' : 'Track order'}
                        </button>
                      </form>
                    </section>
                  </div>
                </div>
              </motion.aside>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body,
      )
    : null;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={
          hasOrders
            ? `Track your orders — ${badgeCount} tracked${hasActiveOrder ? ', active updates' : ''}`
            : 'Track your order'
        }
        className={cn(
          'group inline-flex h-9 shrink-0 items-center gap-2 rounded-full border px-3 text-[0.75rem] font-medium transition-all duration-300',
          hasOrders
            ? 'border-accent/35 bg-accent/[0.08] text-bone hover:border-accent/60 hover:bg-accent/[0.14]'
            : 'border-line bg-white/[0.03] text-muted hover:border-accent/40 hover:bg-accent/[0.06] hover:text-bone',
        )}
      >
        <span className="relative grid size-4 shrink-0 place-items-center">
          {hasOrders && hasActiveOrder ? (
            <>
              <span
                aria-hidden
                className="absolute inline-flex size-2.5 animate-ping rounded-full bg-accent opacity-60 motion-reduce:animate-none"
              />
              <span aria-hidden className="relative inline-flex size-2 rounded-full bg-accent shadow-[0_0_8px_1px_rgba(254,119,67,0.7)]" />
            </>
          ) : (
            <Package aria-hidden className="size-3.5 text-accent" />
          )}
        </span>
        <span className="hidden sm:inline">
          {hasOrders ? `My Orders (${badgeCount})` : 'Track Order'}
        </span>
        <span className="sm:hidden">{hasOrders ? `Orders (${badgeCount})` : 'Track'}</span>
      </button>
      {drawer}
    </>
  );
}

function CustomerOrderCard({
  order,
  onForget,
}: {
  order: PublicOrder;
  onForget: (id: string) => void;
}) {
  const cancelled = order.status === 'CANCELLED';
  const currentStep = order.status === 'CANCELLED' ? -1 : PROGRESS_INDEX[order.status];
  const message = ORDER_STATUS_MESSAGES[order.status];

  return (
    <article className="overflow-hidden rounded-2xl border border-line bg-white/[0.02]">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-4 py-4 sm:px-5">
        <div className="min-w-0">
          <p className="font-display text-[1.375rem] font-semibold tracking-[-0.03em] text-sheen tabular-nums">
            {order.id}
          </p>
          <p className="mt-0.5 text-[0.75rem] text-muted-2">
            {order.firstName} · Placed {submittedFormatter.format(new Date(order.createdAt))}
          </p>
        </div>
        <span
          className={cn(
            'inline-flex items-center rounded-full border px-2.5 py-1 text-[0.6875rem] font-medium',
            ORDER_STATUS_STYLES[order.status],
          )}
        >
          {ORDER_STATUS_LABELS[order.status]}
        </span>
      </div>

      <div className="space-y-4 px-4 py-4 sm:px-5">
        <dl className="grid grid-cols-2 gap-3">
          <div className="min-w-0">
            <dt className="text-[0.625rem] uppercase tracking-[0.14em] text-muted-2">Service</dt>
            <dd className="mt-1 truncate text-[0.8125rem] font-medium text-bone">{order.serviceType}</dd>
          </div>
          <div className="min-w-0">
            <dt className="text-[0.625rem] uppercase tracking-[0.14em] text-muted-2">Plan</dt>
            <dd className="mt-1 truncate text-[0.8125rem] font-medium text-bone">{order.plan ?? '—'}</dd>
          </div>
          <div className="min-w-0">
            <dt className="text-[0.625rem] uppercase tracking-[0.14em] text-muted-2">Hosting duration</dt>
            <dd className="mt-1 truncate text-[0.8125rem] font-medium text-bone">{order.planDuration ?? '—'}</dd>
          </div>
          <div className="min-w-0">
            <dt className="text-[0.625rem] uppercase tracking-[0.14em] text-muted-2">Domain duration</dt>
            <dd className="mt-1 truncate text-[0.8125rem] font-medium text-bone">{order.domainDuration ?? '—'}</dd>
          </div>
        </dl>

        {cancelled ? (
          <div className="flex items-start gap-2.5 rounded-xl border border-rose-400/25 bg-rose-400/[0.06] px-3.5 py-3">
            <AlertTriangle aria-hidden className="mt-0.5 size-4 shrink-0 text-rose-300" />
            <div>
              <p className="text-[0.8125rem] font-medium text-rose-200">Order cancelled</p>
              <p className="mt-0.5 text-[0.75rem] leading-relaxed text-muted">{message}</p>
            </div>
          </div>
        ) : (
          <>
            <ol className="flex items-start gap-1" aria-label="Order progress">
              {PROGRESS_STEPS.map((step, index) => {
                const complete = index <= currentStep;
                const current = index === currentStep;
                return (
                  <li key={step} className="flex flex-1 flex-col items-center gap-1.5 text-center">
                    <span className="flex w-full items-center">
                      <span
                        aria-hidden
                        className={cn(
                          'h-px flex-1 transition-colors',
                          index === 0 ? 'bg-transparent' : complete ? 'bg-accent/70' : 'bg-line-2',
                        )}
                      />
                      <span
                        className={cn(
                          'grid size-5 shrink-0 place-items-center rounded-full border text-[0.5625rem] font-semibold transition-colors',
                          complete
                            ? 'border-accent bg-accent text-ink'
                            : 'border-line-2 bg-ink-2 text-muted-2',
                          current && 'ring-2 ring-accent/25',
                        )}
                      >
                        {complete ? <Check aria-hidden className="size-3" /> : index + 1}
                      </span>
                      <span
                        aria-hidden
                        className={cn(
                          'h-px flex-1 transition-colors',
                          index === PROGRESS_STEPS.length - 1
                            ? 'bg-transparent'
                            : index < currentStep
                              ? 'bg-accent/70'
                              : 'bg-line-2',
                        )}
                      />
                    </span>
                    <span
                      className={cn(
                        'text-[0.625rem] leading-tight',
                        current ? 'font-medium text-bone' : complete ? 'text-muted' : 'text-muted-2',
                      )}
                    >
                      {step}
                    </span>
                  </li>
                );
              })}
            </ol>

            <div className="flex items-start gap-2.5 rounded-xl border border-accent/20 bg-accent/[0.05] px-3.5 py-3">
              <Sparkles aria-hidden className="mt-0.5 size-4 shrink-0 text-accent" />
              <p className="text-[0.8125rem] leading-relaxed text-bone/90">{message}</p>
            </div>
          </>
        )}

        <div className="flex items-center justify-between gap-3 border-t border-line pt-3 text-[0.6875rem] text-muted-2">
          <span className="inline-flex items-center gap-1.5">
            <Clock3 aria-hidden className="size-3" />
            Updated {submittedFormatter.format(new Date(order.updatedAt))}
          </span>
          <button
            type="button"
            onClick={() => onForget(order.id)}
            className="text-muted-2 underline decoration-line-2 underline-offset-4 transition-colors hover:text-bone"
          >
            Remove from this device
          </button>
        </div>
      </div>
    </article>
  );
}
