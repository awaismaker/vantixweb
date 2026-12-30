import { NextResponse } from 'next/server';
import { logger } from '@/server/logger';
import { getPublicOrderByIdAndEmail, getPublicOrdersByIds } from '@/server/orders/repository';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const log = logger.child('api.orders.track');

const noStore = { 'Cache-Control': 'no-store, max-age=0' } as const;
const ORDER_ID_PATTERN = /^VX-\d+$/i;
const MAX_IDS = 20;

function normaliseIds(raw: string): string[] {
  const seen = new Set<string>();
  for (const part of raw.split(',')) {
    const id = part.trim().toUpperCase();
    if (ORDER_ID_PATTERN.test(id)) seen.add(id);
    if (seen.size >= MAX_IDS) break;
  }
  return [...seen];
}

/**
 * Public order tracking.
 *
 *   GET /api/orders/track?ids=VX-1001,VX-1002
 *   GET /api/orders/track?id=VX-1006&email=client@example.com
 *
 * No authentication: the ids are bearer references for a browser that placed
 * the order, and the id + email form lets a client recover their orders on a
 * different device. Responses only ever contain the public `PublicOrder`
 * projection (first name, service, plan, timeline, status, timestamps) — never
 * admin notes, contact details or the project brief. A mismatched email simply
 * returns an empty list so the endpoint cannot be used to probe order emails.
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const rawIds = searchParams.get('ids');
  const id = searchParams.get('id')?.trim() ?? '';
  const email = searchParams.get('email')?.trim() ?? '';

  try {
    if (rawIds !== null) {
      const ids = normaliseIds(rawIds);
      const orders = ids.length > 0 ? await getPublicOrdersByIds(ids) : [];
      return NextResponse.json({ ok: true, orders }, { headers: noStore });
    }

    if (id || email) {
      if (!id || !email) {
        return NextResponse.json(
          { error: 'Enter both your order ID and email address.' },
          { status: 400, headers: noStore },
        );
      }
      if (!ORDER_ID_PATTERN.test(id)) {
        return NextResponse.json({ ok: true, orders: [] }, { headers: noStore });
      }
      const order = await getPublicOrderByIdAndEmail(id, email);
      return NextResponse.json({ ok: true, orders: order ? [order] : [] }, { headers: noStore });
    }

    return NextResponse.json(
      { error: 'Provide order ids, or an order id and email address.' },
      { status: 400, headers: noStore },
    );
  } catch (error) {
    log.error('failed to look up public order status', {
      detail: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json(
      { error: 'Could not look up your order just now. Please try again in a moment.' },
      { status: 500, headers: noStore },
    );
  }
}
