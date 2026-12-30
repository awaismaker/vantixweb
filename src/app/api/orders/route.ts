import { NextResponse } from 'next/server';
import { can } from '@/lib/permissions';
import { isOrderStatus, type OrderStatus } from '@/lib/orders';
import { createOrderSchema, fieldErrorsFromZod } from '@/lib/validation/order';
import { getSession } from '@/server/auth/rbac';
import { logger } from '@/server/logger';
import { createOrder, getOrderStats, listOrders } from '@/server/orders/repository';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const log = logger.child('api.orders');

const noStore = { 'Cache-Control': 'private, no-store, max-age=0' } as const;

/**
 * POST is public: it is the intake endpoint behind /start-project.
 * GET is admin-only: order rows contain client contact details and internal
 * notes, so it is gated by the same `leads:read` capability as the CRM.
 */
export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  }

  const parsed = createOrderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: 'Please check the highlighted fields and try again.',
        fieldErrors: fieldErrorsFromZod(parsed.error),
      },
      { status: 422 },
    );
  }

  // Honeypot. Real visitors never see or fill this field; bots usually do.
  if (parsed.data.website) {
    log.warn('order submission rejected by honeypot');
    return NextResponse.json({ error: 'Submission rejected.' }, { status: 400 });
  }

  try {
    const order = await createOrder({
      clientName: parsed.data.clientName,
      clientEmail: parsed.data.clientEmail,
      clientPhone: parsed.data.clientPhone,
      companyName: parsed.data.companyName,
      serviceType: parsed.data.serviceType,
      plan: parsed.data.plan ?? null,
      planDuration: parsed.data.planDuration ?? null,
      domainDuration: parsed.data.domainDuration ?? null,
      budgetRange: parsed.data.budgetRange ?? null,
      timeline: parsed.data.timeline,
      projectDetails: parsed.data.projectDetails,
    });

    log.info('project order created', { orderId: order.id, serviceType: order.serviceType });
    return NextResponse.json({ ok: true, order }, { status: 201, headers: noStore });
  } catch (error) {
    log.error('failed to create project order', {
      detail: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json(
      { error: 'We could not save your brief just now. Please try again in a moment.' },
      { status: 500 },
    );
  }
}

export async function GET(request: Request) {
  const session = await getSession();
  if (!session?.user) {
    return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  }
  if (!can(session, 'leads:read')) {
    return NextResponse.json({ error: 'You do not have permission to view orders.' }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const rawStatus = searchParams.get('status');
  const query = searchParams.get('q') ?? searchParams.get('search') ?? undefined;
  const rawToday = searchParams.get('today');
  const today = rawToday === '1' || rawToday === 'true';
  const rawTzOffset = searchParams.get('tzOffset');
  const parsedTzOffset = rawTzOffset !== null ? Number(rawTzOffset) : 0;
  const tzOffsetMinutes = Number.isFinite(parsedTzOffset) ? parsedTzOffset : 0;

  if (rawStatus && rawStatus !== 'ALL' && !isOrderStatus(rawStatus)) {
    return NextResponse.json({ error: 'Unknown order status.' }, { status: 400 });
  }

  const status: OrderStatus | undefined = rawStatus && rawStatus !== 'ALL' && isOrderStatus(rawStatus) ? rawStatus : undefined;

  try {
    const [orders, stats] = await Promise.all([
      listOrders({
        status,
        query: query ?? undefined,
        today,
        tzOffsetMinutes,
      }),
      getOrderStats(tzOffsetMinutes),
    ]);

    return NextResponse.json({ orders, stats }, { headers: noStore });
  } catch (error) {
    log.error('failed to list project orders', {
      detail: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json({ error: 'Could not load orders.' }, { status: 500 });
  }
}
