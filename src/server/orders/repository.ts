import 'server-only';
import { Pool, types } from 'pg';
import type {
  DomainDuration,
  OrderStats,
  OrderStatus,
  PlanTier,
  ProjectOrder,
  PublicOrder,
  StoredPlanDuration,
} from '@/lib/orders';

/**
 * `createdAt` / `updatedAt` are `timestamp without time zone` columns populated
 * with UTC wall-clock time (the DB session runs in UTC). node-postgres parses
 * that OID as local time by default, which silently shifts every order by the
 * server's UTC offset. Parse it explicitly as UTC so API/tracker timestamps and
 * the "Today" filters all agree.
 */
types.setTypeParser(1114, (value: string) => new Date(`${value.replace(' ', 'T')}Z`));

/**
 * Window used by the "Today" KPI/filter. Postgres columns store UTC wall time,
 * while the admin's calendar day depends on their browser offset (minutes west
 * of UTC, as returned by `Date#getTimezoneOffset`). The expression shifts UTC
 * into the admin's local wall time, truncates to local midnight, then shifts
 * back to the UTC-wall representation stored in the column.
 */
const TODAY_CONDITION = (param: string) =>
  `("createdAt" >= date_trunc('day', (NOW() AT TIME ZONE 'UTC') - make_interval(mins => ${param}::int)) + make_interval(mins => ${param}::int))`;

function normaliseTzOffset(value: number | undefined): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 0;
  return Math.max(-840, Math.min(840, Math.round(value)));
}

/**
 * Project-order persistence.
 *
 * This feature talks to Postgres through `pg` directly rather than through the
 * app's existing `db` compatibility layer. Order rows need real filtering,
 * atomic sequence-backed reference codes and parameterised search — the three
 * things a hand-built findMany substitute cannot do safely. The Prisma model
 * in schema.prisma remains the canonical description of the table.
 */

type OrderRow = {
  id: string;
  clientName: string;
  clientEmail: string;
  clientPhone: string | null;
  companyName: string | null;
  serviceType: string;
  plan: string | null;
  planDuration: string | null;
  domainDuration: string | null;
  budgetRange: string | null;
  timeline: string;
  projectDetails: string;
  status: OrderStatus;
  adminNotes: string | null;
  createdAt: Date | string;
  updatedAt: Date | string;
};

type StatsRow = {
  total: number;
  today: number;
  new: number;
  reviewing: number;
  inProgress: number;
  completed: number;
  cancelled: number;
};

const globalForOrders = globalThis as unknown as { __vantixOrdersPool?: Pool };

function getPool(): Pool {
  if (!globalForOrders.__vantixOrdersPool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error('DATABASE_URL is not configured.');
    }

    globalForOrders.__vantixOrdersPool = new Pool({
      connectionString,
      max: 5,
      idleTimeoutMillis: 30_000,
      ssl: /localhost|127\.0\.0\.1/.test(connectionString) ? undefined : { rejectUnauthorized: false },
    });
  }

  return globalForOrders.__vantixOrdersPool;
}

function toIso(value: Date | string): string {
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

function mapOrder(row: OrderRow): ProjectOrder {
  return {
    id: row.id,
    clientName: row.clientName,
    clientEmail: row.clientEmail,
    clientPhone: row.clientPhone,
    companyName: row.companyName,
    serviceType: row.serviceType,
    plan: row.plan as PlanTier | null,
    planDuration: row.planDuration as StoredPlanDuration | null,
    domainDuration: row.domainDuration as DomainDuration | null,
    budgetRange: row.budgetRange,
    timeline: row.timeline,
    projectDetails: row.projectDetails,
    status: row.status,
    adminNotes: row.adminNotes,
    createdAt: toIso(row.createdAt),
    updatedAt: toIso(row.updatedAt),
  };
}

export type CreateOrderRecord = {
  clientName: string;
  clientEmail: string;
  clientPhone: string | null;
  companyName: string | null;
  serviceType: string;
  plan: string | null;
  planDuration: string | null;
  domainDuration: string | null;
  /** Legacy budget bracket; null for orders placed through the plan/duration form. */
  budgetRange: string | null;
  timeline: string;
  projectDetails: string;
};

export async function listOrders(params: {
  status?: OrderStatus;
  query?: string;
  /** Restrict to orders submitted on the admin's local calendar day. */
  today?: boolean;
  /** Browser `Date#getTimezoneOffset()` value, minutes west of UTC. */
  tzOffsetMinutes?: number;
}): Promise<ProjectOrder[]> {
  const conditions: string[] = [];
  const values: unknown[] = [];

  if (params.status) {
    values.push(params.status);
    conditions.push(`"status"::text = $${values.length}`);
  }

  if (params.today) {
    values.push(normaliseTzOffset(params.tzOffsetMinutes));
    conditions.push(TODAY_CONDITION(`$${values.length}`));
  }

  const query = params.query?.trim();
  if (query) {
    values.push(`%${query}%`);
    const ref = `$${values.length}`;
    conditions.push(
      `("clientName" ILIKE ${ref} OR "clientEmail" ILIKE ${ref} OR COALESCE("companyName", '') ILIKE ${ref} OR "id" ILIKE ${ref})`,
    );
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const result = await getPool().query<OrderRow>(
    `SELECT * FROM "project_orders" ${where} ORDER BY "createdAt" DESC`,
    values,
  );

  return result.rows.map(mapOrder);
}

export async function getOrderStats(tzOffsetMinutes = 0): Promise<OrderStats> {
  const offset = normaliseTzOffset(tzOffsetMinutes);
  const result = await getPool().query<StatsRow>(
    `
      SELECT
        COUNT(*)::int AS "total",
        COUNT(*) FILTER (WHERE ${TODAY_CONDITION('$1')})::int AS "today",
        COUNT(*) FILTER (WHERE "status" = 'NEW')::int AS "new",
        COUNT(*) FILTER (WHERE "status" = 'REVIEWING')::int AS "reviewing",
        COUNT(*) FILTER (WHERE "status" = 'IN_PROGRESS')::int AS "inProgress",
        COUNT(*) FILTER (WHERE "status" = 'COMPLETED')::int AS "completed",
        COUNT(*) FILTER (WHERE "status" = 'CANCELLED')::int AS "cancelled"
      FROM "project_orders"
    `,
    [offset],
  );

  const row = result.rows[0];
  if (!row) {
    return { total: 0, today: 0, new: 0, reviewing: 0, inProgress: 0, completed: 0, cancelled: 0 };
  }
  return row;
}

export async function getOrderById(id: string): Promise<ProjectOrder | null> {
  const result = await getPool().query<OrderRow>('SELECT * FROM "project_orders" WHERE "id" = $1', [id]);
  const row = result.rows[0];
  return row ? mapOrder(row) : null;
}

export async function createOrder(input: CreateOrderRecord): Promise<ProjectOrder> {
  const result = await getPool().query<OrderRow>(
    `
      INSERT INTO "project_orders" (
        "id", "clientName", "clientEmail", "clientPhone", "companyName",
        "serviceType", "plan", "planDuration", "domainDuration", "budgetRange",
        "timeline", "projectDetails", "status"
      )
      VALUES (
        'VX-' || nextval('project_order_code_seq'),
        $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, 'NEW'
      )
      RETURNING *
    `,
    [
      input.clientName,
      input.clientEmail,
      input.clientPhone,
      input.companyName,
      input.serviceType,
      input.plan,
      input.planDuration,
      input.domainDuration,
      input.budgetRange,
      input.timeline,
      input.projectDetails,
    ],
  );

  const row = result.rows[0];
  if (!row) throw new Error('Order insert returned no row.');
  return mapOrder(row);
}

export async function updateOrder(
  id: string,
  input: { status?: OrderStatus; adminNotes?: string | null },
): Promise<ProjectOrder | null> {
  const assignments: string[] = [];
  const values: unknown[] = [];

  if (input.status !== undefined) {
    values.push(input.status);
    assignments.push(`"status" = $${values.length}::"OrderStatus"`);
  }

  if (input.adminNotes !== undefined) {
    const notes = input.adminNotes?.trim();
    values.push(notes && notes.length > 0 ? notes : null);
    assignments.push(`"adminNotes" = $${values.length}`);
  }

  if (assignments.length === 0) {
    return getOrderById(id);
  }

  values.push(id);
  const result = await getPool().query<OrderRow>(
    `
      UPDATE "project_orders"
      SET ${assignments.join(', ')}, "updatedAt" = NOW()
      WHERE "id" = $${values.length}
      RETURNING *
    `,
    values,
  );

  const row = result.rows[0];
  return row ? mapOrder(row) : null;
}

export async function deleteOrder(id: string): Promise<ProjectOrder | null> {
  const result = await getPool().query<OrderRow>(
    'DELETE FROM "project_orders" WHERE "id" = $1 RETURNING *',
    [id],
  );
  const row = result.rows[0];
  return row ? mapOrder(row) : null;
}

/* ---------------------------------------------------------------------------
 * Public order tracking
 *
 * These queries select only the columns the public tracker is allowed to see.
 * `adminNotes`, contact details and the brief never leave Postgres here, so a
 * future field added to the table cannot accidentally leak through this API.
 * ------------------------------------------------------------------------- */

type PublicOrderRow = {
  id: string;
  clientName: string;
  serviceType: string;
  plan: string | null;
  planDuration: string | null;
  domainDuration: string | null;
  timeline: string;
  status: OrderStatus;
  createdAt: Date | string;
  updatedAt: Date | string;
};

const PUBLIC_ORDER_COLUMNS = `
  "id", "clientName", "serviceType", "plan", "planDuration", "domainDuration",
  "timeline", "status", "createdAt", "updatedAt"
`;

function mapPublicOrder(row: PublicOrderRow): PublicOrder {
  const trimmedName = (row.clientName ?? '').trim();
  return {
    id: row.id,
    firstName: trimmedName ? trimmedName.split(/\s+/)[0] : 'there',
    serviceType: row.serviceType,
    plan: row.plan as PlanTier | null,
    planDuration: row.planDuration as StoredPlanDuration | null,
    domainDuration: row.domainDuration as DomainDuration | null,
    timeline: row.timeline,
    status: row.status,
    createdAt: toIso(row.createdAt),
    updatedAt: toIso(row.updatedAt),
  };
}

export async function getPublicOrdersByIds(ids: string[]): Promise<PublicOrder[]> {
  if (ids.length === 0) return [];
  const result = await getPool().query<PublicOrderRow>(
    `
      SELECT ${PUBLIC_ORDER_COLUMNS}
      FROM "project_orders"
      WHERE UPPER("id") = ANY($1::text[])
      ORDER BY "createdAt" DESC
    `,
    [ids.map((id) => id.toUpperCase())],
  );
  return result.rows.map(mapPublicOrder);
}

export async function getPublicOrderByIdAndEmail(id: string, email: string): Promise<PublicOrder | null> {
  const result = await getPool().query<PublicOrderRow>(
    `
      SELECT ${PUBLIC_ORDER_COLUMNS}
      FROM "project_orders"
      WHERE UPPER("id") = $1 AND LOWER("clientEmail") = LOWER($2)
      LIMIT 1
    `,
    [id.toUpperCase(), email.trim()],
  );
  const row = result.rows[0];
  return row ? mapPublicOrder(row) : null;
}
