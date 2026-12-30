import { NextResponse } from 'next/server';
import { can } from '@/lib/permissions';
import { updateOrderSchema, fieldErrorsFromZod } from '@/lib/validation/order';
import { getSession } from '@/server/auth/rbac';
import { logger } from '@/server/logger';
import { deleteOrder, getOrderById, getOrderStats, updateOrder } from '@/server/orders/repository';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const log = logger.child('api.orders.id');
const noStore = { 'Cache-Control': 'private, no-store, max-age=0' } as const;

type RouteContext = { params: Promise<{ id: string }> };

async function requireAdmin() {
  const session = await getSession();
  if (!session?.user) {
    return { session: null, response: NextResponse.json({ error: 'Authentication required.' }, { status: 401 }) };
  }
  if (!can(session, 'admin:access')) {
    return { session: null, response: NextResponse.json({ error: 'Admin access required.' }, { status: 403 }) };
  }
  return { session, response: null };
}

export async function GET(_request: Request, { params }: RouteContext) {
  const { session, response } = await requireAdmin();
  if (!session) return response;
  if (!can(session, 'leads:read')) {
    return NextResponse.json({ error: 'You do not have permission to view orders.' }, { status: 403 });
  }

  const { id } = await params;
  try {
    const order = await getOrderById(id);
    if (!order) return NextResponse.json({ error: 'Order not found.' }, { status: 404 });
    return NextResponse.json({ order }, { headers: noStore });
  } catch (error) {
    log.error('failed to load project order', {
      orderId: id,
      detail: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json({ error: 'Could not load this order.' }, { status: 500 });
  }
}

export async function PATCH(request: Request, { params }: RouteContext) {
  const { session, response } = await requireAdmin();
  if (!session) return response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  }

  const parsed = updateOrderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Please check the submitted values.', fieldErrors: fieldErrorsFromZod(parsed.error) },
      { status: 422 },
    );
  }

  if (parsed.data.status !== undefined && !can(session, 'leads:status')) {
    return NextResponse.json({ error: 'You do not have permission to change order status.' }, { status: 403 });
  }
  if (parsed.data.adminNotes !== undefined && !can(session, 'leads:notes')) {
    return NextResponse.json({ error: 'You do not have permission to edit admin notes.' }, { status: 403 });
  }

  const { id } = await params;
  const rawTzOffset = new URL(request.url).searchParams.get('tzOffset');
  const parsedTzOffset = rawTzOffset !== null ? Number(rawTzOffset) : 0;
  const tzOffsetMinutes = Number.isFinite(parsedTzOffset) ? parsedTzOffset : 0;
  try {
    const order = await updateOrder(id, {
      status: parsed.data.status,
      adminNotes: parsed.data.adminNotes,
    });
    if (!order) return NextResponse.json({ error: 'Order not found.' }, { status: 404 });

    const stats = await getOrderStats(tzOffsetMinutes);
    log.info('project order updated', {
      orderId: id,
      status: parsed.data.status,
      notesChanged: parsed.data.adminNotes !== undefined,
      actor: session.user.email,
    });

    return NextResponse.json({ ok: true, order, stats }, { headers: noStore });
  } catch (error) {
    log.error('failed to update project order', {
      orderId: id,
      detail: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json({ error: 'Could not update this order.' }, { status: 500 });
  }
}

export async function DELETE(request: Request, { params }: RouteContext) {
  const { session, response } = await requireAdmin();
  if (!session) return response;
  if (!can(session, 'leads:delete')) {
    return NextResponse.json({ error: 'You do not have permission to delete orders.' }, { status: 403 });
  }

  const { id } = await params;
  const rawTzOffset = new URL(request.url).searchParams.get('tzOffset');
  const parsedTzOffset = rawTzOffset !== null ? Number(rawTzOffset) : 0;
  const tzOffsetMinutes = Number.isFinite(parsedTzOffset) ? parsedTzOffset : 0;
  try {
    const order = await deleteOrder(id);
    if (!order) return NextResponse.json({ error: 'Order not found.' }, { status: 404 });

    const stats = await getOrderStats(tzOffsetMinutes);
    log.warn('project order deleted', { orderId: id, actor: session.user.email });

    return NextResponse.json({ ok: true, deleted: order, stats }, { headers: noStore });
  } catch (error) {
    log.error('failed to delete project order', {
      orderId: id,
      detail: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json({ error: 'Could not delete this order.' }, { status: 500 });
  }
}
