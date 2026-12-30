'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Bell,
  BellRing,
  CheckCheck,
  Package,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  ORDER_STATUS_LABELS,
  ORDER_STATUS_STYLES,
  type ProjectOrder,
} from '@/lib/orders';
import { cn } from '@/lib/utils';

const SEEN_KEY = 'vantixweb:admin-seen-order-ids';
const MUTED_KEY = 'vantixweb:admin-order-sound-muted';
const POLL_MS = 15_000;
const TOAST_MS = 9_000;
const MAX_SEEN = 300;
const DROPDOWN_LIMIT = 8;

type OrdersPayload = { orders?: ProjectOrder[]; error?: string };
type ToastEntry = { order: ProjectOrder };

function readSeenIds(): Set<string> | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(SEEN_KEY);
    if (raw === null) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return new Set();
    return new Set(parsed.filter((value): value is string => typeof value === 'string'));
  } catch {
    return null;
  }
}

function persistSeenIds(ids: Set<string>) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SEEN_KEY, JSON.stringify([...ids].slice(0, MAX_SEEN)));
  } catch {
    /* Storage may be unavailable (private mode / quota). The in-memory state still works. */
  }
}

function readMuted(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(MUTED_KEY) === '1';
  } catch {
    return false;
  }
}

function persistMuted(muted: boolean) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(MUTED_KEY, muted ? '1' : '0');
  } catch {
    /* ignore */
  }
}

function timeAgo(iso: string, now = Date.now()): string {
  const timestamp = new Date(iso).getTime();
  if (!Number.isFinite(timestamp)) return '';
  const seconds = Math.max(0, Math.floor((now - timestamp) / 1000));
  if (seconds < 45) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${Math.max(1, minutes)}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

function planLabel(order: ProjectOrder): string {
  return order.plan ?? order.budgetRange ?? 'Custom project';
}

/** Soft two-note chime built with Web Audio — no audio assets required. */
function playChime(ctx: AudioContext) {
  if (ctx.state === 'suspended') void ctx.resume();
  const start = ctx.currentTime + 0.02;
  const notes = [
    { frequency: 783.99, at: start }, // G5
    { frequency: 1046.5, at: start + 0.13 }, // C6
  ];

  for (const { frequency, at } of notes) {
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(frequency, at);
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(0.085, at + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.32);
    oscillator.connect(gain);
    gain.connect(ctx.destination);
    oscillator.start(at);
    oscillator.stop(at + 0.34);
  }
}

/**
 * Admin header order bell.
 *
 * Polls `GET /api/orders` every 15 seconds. Orders not yet acknowledged in
 * localStorage count as unread; brand-new arrivals while the dashboard is open
 * also raise an orange toast and a subtle Web Audio chime (mutable below).
 * Clicking an order navigates to `/admin/orders?order=VX-####`, which the
 * orders manager uses to slide open that order's drawer.
 */
export function OrderNotificationBell() {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [orders, setOrders] = useState<ProjectOrder[]>([]);
  const [seenIds, setSeenIds] = useState<Set<string>>(() => new Set());
  const [open, setOpen] = useState(false);
  const [muted, setMuted] = useState(false);
  const [toasts, setToasts] = useState<ToastEntry[]>([]);

  const containerRef = useRef<HTMLDivElement>(null);
  const seenRef = useRef<Set<string> | null>(null);
  const knownOrderIdsRef = useRef<Set<string>>(new Set());
  const hasFetchedRef = useRef(false);
  const mutedRef = useRef(false);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const toastTimersRef = useRef<Map<string, number>>(new Map());

  // Hydrate browser-persisted state after mount (keeps SSR markup stable).
  useEffect(() => {
    setMounted(true);
    const storedSeen = readSeenIds();
    seenRef.current = storedSeen;
    if (storedSeen) setSeenIds(storedSeen);

    const storedMuted = readMuted();
    mutedRef.current = storedMuted;
    setMuted(storedMuted);
  }, []);

  const ensureAudioContext = useCallback((): AudioContext | null => {
    if (mutedRef.current) return null;
    try {
      if (!audioCtxRef.current) {
        const AudioCtor =
          window.AudioContext ??
          (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtor) return null;
        audioCtxRef.current = new AudioCtor();
      }
      if (audioCtxRef.current.state === 'suspended') {
        void audioCtxRef.current.resume();
      }
      return audioCtxRef.current;
    } catch {
      return null;
    }
  }, []);

  // Browsers require a user gesture before audio can play; warm it up on the
  // first interaction so later automatic order chimes are allowed to sound.
  useEffect(() => {
    const unlock = () => {
      ensureAudioContext();
    };
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, [ensureAudioContext]);

  const dismissToast = useCallback((orderId: string) => {
    const timer = toastTimersRef.current.get(orderId);
    if (timer !== undefined) {
      window.clearTimeout(timer);
      toastTimersRef.current.delete(orderId);
    }
    setToasts((prev) => prev.filter((entry) => entry.order.id !== orderId));
  }, []);

  const scheduleToastDismiss = useCallback((orderId: string) => {
    const existing = toastTimersRef.current.get(orderId);
    if (existing !== undefined) window.clearTimeout(existing);
    const timer = window.setTimeout(() => {
      toastTimersRef.current.delete(orderId);
      setToasts((prev) => prev.filter((entry) => entry.order.id !== orderId));
    }, TOAST_MS);
    toastTimersRef.current.set(orderId, timer);
  }, []);

  useEffect(() => {
    const timers = toastTimersRef.current;
    return () => {
      for (const timer of timers.values()) window.clearTimeout(timer);
      timers.clear();
    };
  }, []);

  const announceOrders = useCallback(
    (fresh: ProjectOrder[]) => {
      if (fresh.length === 0) return;
      const sorted = [...fresh].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      );
      setToasts((prev) => [...sorted.map((order) => ({ order })), ...prev].slice(0, 3));
      for (const order of sorted) scheduleToastDismiss(order.id);

      if (!mutedRef.current) {
        const ctx = ensureAudioContext();
        if (ctx) {
          try {
            playChime(ctx);
          } catch {
            /* Audio is best-effort; the toast still appears. */
          }
        }
      }
    },
    [ensureAudioContext, scheduleToastDismiss],
  );

  const ingestOrders = useCallback(
    (incoming: ProjectOrder[]) => {
      setOrders(incoming);
      const currentIds = new Set(incoming.map((order) => order.id));

      if (seenRef.current === null) {
        // First load on this browser: treat existing orders as the baseline so
        // the badge lights up only for orders that arrive from now on.
        seenRef.current = new Set(currentIds);
        setSeenIds(new Set(currentIds));
        persistSeenIds(currentIds);
      } else if (hasFetchedRef.current) {
        const fresh = incoming.filter((order) => !knownOrderIdsRef.current.has(order.id));
        if (fresh.length > 0) announceOrders(fresh);
      }

      knownOrderIdsRef.current = currentIds;
      hasFetchedRef.current = true;
    },
    [announceOrders],
  );

  // Poll the admin orders endpoint while the admin shell is mounted.
  useEffect(() => {
    let disposed = false;
    let controller: AbortController | null = null;

    async function poll() {
      controller?.abort();
      controller = new AbortController();
      try {
        const response = await fetch('/api/orders', {
          cache: 'no-store',
          signal: controller.signal,
        });
        if (!response.ok) return;
        const payload = (await response.json().catch(() => null)) as OrdersPayload | null;
        if (disposed || !payload || !Array.isArray(payload.orders)) return;
        ingestOrders(payload.orders);
      } catch (caught) {
        if (caught instanceof DOMException && caught.name === 'AbortError') return;
        /* Keep the last known list; the next poll retries. */
      }
    }

    void poll();
    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible') void poll();
    }, POLL_MS);

    const onVisibility = () => {
      if (document.visibilityState === 'visible') void poll();
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      disposed = true;
      controller?.abort();
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [ingestOrders]);

  // Close the dropdown on outside click / Escape.
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const unreadIds = useMemo(
    () => new Set(orders.filter((order) => !seenIds.has(order.id)).map((order) => order.id)),
    [orders, seenIds],
  );
  const unreadCount = unreadIds.size;
  const latestOrders = useMemo(() => orders.slice(0, DROPDOWN_LIMIT), [orders]);

  const markAllRead = useCallback(() => {
    const next = new Set(orders.map((order) => order.id));
    seenRef.current = next;
    setSeenIds(next);
    persistSeenIds(next);
  }, [orders]);

  const toggleMuted = () => {
    const next = !mutedRef.current;
    mutedRef.current = next;
    setMuted(next);
    persistMuted(next);
    if (!next) {
      const ctx = ensureAudioContext();
      if (ctx) {
        try {
          playChime(ctx);
        } catch {
          /* ignore */
        }
      }
    }
  };

  const openOrder = useCallback(
    (orderId: string) => {
      setOpen(false);
      router.push(`/admin/orders?order=${encodeURIComponent(orderId)}`);
    },
    [router],
  );

  const toastsPortal =
    mounted && toasts.length > 0
      ? createPortal(
          <div
            aria-live="polite"
            aria-atomic="false"
            className="pointer-events-none fixed bottom-5 right-4 z-[130] flex w-[min(22rem,calc(100vw-2rem))] flex-col gap-2.5 sm:right-6"
          >
            {toasts.map(({ order }) => (
              <OrderToast
                key={order.id}
                order={order}
                onOpen={() => {
                  dismissToast(order.id);
                  openOrder(order.id);
                }}
                onDismiss={() => dismissToast(order.id)}
              />
            ))}
          </div>,
          document.body,
        )
      : null;

  return (
    <>
      <div ref={containerRef} className="relative shrink-0">
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-label={
            unreadCount > 0 ? `Order notifications, ${unreadCount} unread` : 'Order notifications'
          }
          aria-haspopup="menu"
          aria-expanded={open}
          className={cn(
            'relative grid size-9 place-items-center rounded-lg border transition-colors',
            open
              ? 'border-accent/45 bg-accent/[0.10] text-accent'
              : unreadCount > 0
                ? 'border-accent/30 bg-accent/[0.06] text-bone hover:border-accent/50 hover:text-accent'
                : 'border-line text-muted hover:border-line-2 hover:text-bone',
          )}
        >
          <Bell aria-hidden className="size-4" />
          {unreadCount > 0 && (
            <span
              aria-hidden
              className="absolute -right-1.5 -top-1.5 grid min-w-[1.05rem] place-items-center rounded-full bg-accent px-1 py-0.5 text-[0.625rem] font-semibold leading-none text-ink shadow-[0_0_12px_rgba(254,119,67,0.55)] tnum"
            >
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </button>

        {open && (
          <div
            role="menu"
            aria-label="Order notifications"
            className="absolute -right-12 top-[calc(100%+0.6rem)] z-[80] w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-line bg-ink-3 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.92)] sm:right-0"
          >
            <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3.5">
              <div className="min-w-0">
                <p className="text-[0.625rem] font-medium uppercase tracking-[0.18em] text-accent">
                  Live orders
                </p>
                <p className="mt-0.5 font-display text-[0.9375rem] font-semibold tracking-[-0.02em] text-bone">
                  Notifications
                  {unreadCount > 0 && (
                    <span className="ml-2 rounded-full bg-accent/15 px-1.5 py-0.5 align-middle text-[0.625rem] font-semibold text-accent tnum">
                      {unreadCount} new
                    </span>
                  )}
                </p>
              </div>
              <Link
                href="/admin/orders"
                onClick={() => setOpen(false)}
                className="inline-flex shrink-0 items-center gap-1 text-[0.75rem] font-medium text-muted transition-colors hover:text-accent"
              >
                View all
                <ArrowRight aria-hidden className="size-3" />
              </Link>
            </div>

            {latestOrders.length === 0 ? (
              <div className="px-4 py-8 text-center">
                <span className="mx-auto grid size-10 place-items-center rounded-full border border-line bg-white/[0.03] text-muted-2">
                  <Package aria-hidden className="size-4" />
                </span>
                <p className="mt-3 text-[0.8125rem] text-muted">No orders yet</p>
                <p className="mt-1 text-[0.75rem] text-muted-2">
                  New project orders will appear here automatically.
                </p>
              </div>
            ) : (
              <ul className="max-h-[21rem] overflow-y-auto p-1.5">
                {latestOrders.map((order) => {
                  const unread = unreadIds.has(order.id);
                  return (
                    <li key={order.id}>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => openOrder(order.id)}
                        className={cn(
                          'group flex w-full items-start gap-2.5 rounded-xl px-2.5 py-2.5 text-left transition-colors hover:bg-white/[0.04]',
                          unread && 'bg-accent/[0.045]',
                        )}
                      >
                        <span className="mt-1.5 flex size-3 shrink-0 items-center justify-center">
                          {unread ? (
                            <span
                              aria-hidden
                              className="size-2 rounded-full bg-accent shadow-[0_0_8px_1px_rgba(254,119,67,0.65)]"
                            />
                          ) : (
                            <span aria-hidden className="size-1.5 rounded-full bg-line-2" />
                          )}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="flex items-center justify-between gap-2">
                            <span className="text-[0.8125rem] font-semibold text-bone tnum">
                              {order.id}
                            </span>
                            <span className="shrink-0 text-[0.6875rem] text-muted-2">
                              {timeAgo(order.createdAt)}
                            </span>
                          </span>
                          <span className="mt-0.5 block truncate text-[0.8125rem] text-bone/90">
                            {order.clientName}
                          </span>
                          <span className="mt-0.5 block truncate text-[0.75rem] text-muted">
                            {order.serviceType} · {planLabel(order)}
                          </span>
                          <span className="mt-2 flex items-center justify-between gap-2">
                            <span
                              className={cn(
                                'inline-flex items-center rounded-full border px-2 py-0.5 text-[0.625rem] font-medium leading-none',
                                ORDER_STATUS_STYLES[order.status],
                              )}
                            >
                              {ORDER_STATUS_LABELS[order.status]}
                            </span>
                            <ArrowRight
                              aria-hidden
                              className="size-3.5 text-muted-2 transition-colors group-hover:text-accent"
                            />
                          </span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}

            <div className="flex items-center justify-between gap-2 border-t border-line bg-white/[0.015] px-3 py-2.5">
              <button
                type="button"
                onClick={toggleMuted}
                aria-pressed={muted}
                title={muted ? 'Unmute new order chime' : 'Mute new order chime'}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[0.75rem] font-medium transition-colors',
                  muted
                    ? 'text-muted-2 hover:bg-white/[0.04] hover:text-bone'
                    : 'text-muted hover:bg-white/[0.04] hover:text-bone',
                )}
              >
                {muted ? (
                  <VolumeX aria-hidden className="size-3.5" />
                ) : (
                  <Volume2 aria-hidden className="size-3.5 text-accent" />
                )}
                {muted ? 'Chime muted' : 'Chime on'}
              </button>
              <button
                type="button"
                onClick={markAllRead}
                disabled={unreadCount === 0}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[0.75rem] font-medium transition-colors',
                  unreadCount > 0
                    ? 'border-accent/40 bg-accent/10 text-accent hover:bg-accent/15'
                    : 'cursor-default border-line text-muted-2 opacity-55',
                )}
              >
                <CheckCheck aria-hidden className="size-3.5" />
                Mark all as read
              </button>
            </div>
          </div>
        )}
      </div>
      {toastsPortal}
    </>
  );
}

function OrderToast({
  order,
  onOpen,
  onDismiss,
}: {
  order: ProjectOrder;
  onOpen: () => void;
  onDismiss: () => void;
}) {
  return (
    <div className="pointer-events-auto relative overflow-hidden rounded-2xl border border-accent/35 bg-ink-3/95 shadow-[0_24px_60px_-18px_rgba(0,0,0,0.92)] backdrop-blur-xl">
      <span aria-hidden className="absolute inset-y-0 left-0 w-1 bg-accent" />
      <button
        type="button"
        onClick={onOpen}
        className="flex w-full items-start gap-3 py-3.5 pl-5 pr-11 text-left transition-colors hover:bg-white/[0.03]"
      >
        <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-full border border-accent/35 bg-accent/12 text-accent">
          <BellRing aria-hidden className="size-4" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[0.8125rem] font-semibold leading-snug text-bone">
            New order <span className="text-accent tnum">{order.id}</span> from {order.clientName}
            <span className="font-normal text-muted"> — {planLabel(order)}</span>
          </span>
          <span className="mt-1 block truncate text-[0.75rem] text-muted">
            {order.serviceType}
            {order.planDuration ? ` · ${order.planDuration} hosting` : ''}
            {order.domainDuration ? ` · ${order.domainDuration} domain` : ''}
          </span>
          <span className="mt-1.5 inline-flex items-center gap-1 text-[0.6875rem] font-medium uppercase tracking-[0.12em] text-accent">
            Open order
            <ArrowRight aria-hidden className="size-3" />
          </span>
        </span>
      </button>
      <button
        type="button"
        onClick={onDismiss}
        aria-label={`Dismiss notification for ${order.id}`}
        className="absolute right-2.5 top-2.5 grid size-6 place-items-center rounded-md text-muted-2 transition-colors hover:bg-white/[0.06] hover:text-bone"
      >
        <X aria-hidden className="size-3.5" />
      </button>
    </div>
  );
}
