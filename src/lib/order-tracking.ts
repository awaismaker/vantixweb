import type { OrderStatus } from '@/lib/orders';

/**
 * Client-side order tracking helpers.
 *
 * The browser remembers only the public order references (`VX-####`) it placed
 * or successfully looked up. No personal data or status is cached locally —
 * status is always fetched fresh from `GET /api/orders/track` so the tracker
 * reflects the admin dashboard in near real time.
 */

export const TRACKED_ORDERS_KEY = 'vantixweb:tracked-orders';
export const TRACKED_ORDERS_EVENT = 'vantixweb:tracked-orders-changed';
export const OPEN_TRACKER_EVENT = 'vantixweb:open-order-tracker';
export const TRACKER_POLL_MS = 15_000;

export const ORDER_ID_PATTERN = /^VX-\d+$/i;

export function normaliseOrderId(value: string): string {
  return value.trim().toUpperCase();
}

function dispatchChange(ids: string[]) {
  window.dispatchEvent(new CustomEvent(TRACKED_ORDERS_EVENT, { detail: { ids } }));
}

export function getTrackedOrderIds(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(TRACKED_ORDERS_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const seen = new Set<string>();
    for (const item of parsed) {
      if (typeof item !== 'string') continue;
      const id = normaliseOrderId(item);
      if (ORDER_ID_PATTERN.test(id)) seen.add(id);
    }
    return [...seen];
  } catch {
    return [];
  }
}

function writeTrackedOrderIds(ids: string[]) {
  if (typeof window === 'undefined') return ids;
  try {
    window.localStorage.setItem(TRACKED_ORDERS_KEY, JSON.stringify(ids));
  } catch {
    /* Storage can be unavailable (private browsing / quota); tracking still works for this page view. */
  }
  dispatchChange(ids);
  return ids;
}

export function addTrackedOrderId(value: string): string[] {
  const id = normaliseOrderId(value);
  if (!ORDER_ID_PATTERN.test(id)) return getTrackedOrderIds();
  const current = getTrackedOrderIds();
  if (current.includes(id)) return current;
  return writeTrackedOrderIds([id, ...current].slice(0, 20));
}

export function removeTrackedOrderId(value: string): string[] {
  const id = normaliseOrderId(value);
  const next = getTrackedOrderIds().filter((item) => item !== id);
  return writeTrackedOrderIds(next);
}

export function requestOpenTracker() {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(OPEN_TRACKER_EVENT));
}

/** Customer-facing copy for every dashboard status. */
export const ORDER_STATUS_MESSAGES: Record<OrderStatus, string> = {
  NEW: 'Order received — VantixWeb has your brief and will review it shortly.',
  REVIEWING: 'VantixWeb is currently reviewing your order and project scope.',
  IN_PROGRESS: 'Your project is actively in progress with the VantixWeb team.',
  COMPLETED: 'Your project is completed! Check your email for final delivery details.',
  CANCELLED: 'This order was cancelled. Contact VantixWeb if you need assistance.',
};

export const ACTIVE_ORDER_STATUSES: readonly OrderStatus[] = ['NEW', 'REVIEWING', 'IN_PROGRESS'];
