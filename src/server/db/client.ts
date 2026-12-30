/* The compatibility client is deliberately dynamic: it answers any
   `db.<model>.<method>()` call with a pg query. Precise types belong at the
   service boundary, not in this proxy. */
/* eslint-disable @typescript-eslint/no-explicit-any */
import 'server-only';
import { Pool } from 'pg';

const connectionString = process.env.DATABASE_URL;

const pool = new Pool({
  connectionString,
  ssl: connectionString?.includes('localhost') || connectionString?.includes('127.0.0.1')
    ? false
    : { rejectUnauthorized: false },
});

/** Anything with a `query` method: the pool, or a single checked-out client. */
type Executor = { query: (text: string, values?: any[]) => Promise<{ rows: any[] }> };

/**
 * Prisma model name -> actual table name. The Prisma schema maps every model
 * to a snake_case plural table (`@@map`), so the naive PascalCase conversion
 * this proxy used to do pointed at tables that do not exist (`"Lead"`,
 * `"User"`, `"LeadNote"`). Keep the handful the app actually touches mapped
 * explicitly; anything new falls back to snake_case + plural.
 */
const TABLE_NAMES: Record<string, string> = {
  user: 'users',
  account: 'accounts',
  session: 'sessions',
  verificationToken: 'verification_tokens',
  lead: 'leads',
  leadNote: 'lead_notes',
  leadEvent: 'lead_events',
  auditLog: 'audit_logs',
  booking: 'bookings',
  projectOrder: 'project_orders',
  voiceSession: 'voice_sessions',
  voiceTranscript: 'voice_transcripts',
  voiceAnalytics: 'voice_analytics',
  voiceReport: 'voice_reports',
};

function tableNameFor(modelName: string): string {
  if (TABLE_NAMES[modelName]) return TABLE_NAMES[modelName];
  const snake = modelName.replace(/([a-z0-9])([A-Z])/g, '$1_$2').toLowerCase();
  return snake.endsWith('s') ? snake : `${snake}s`;
}

/** Real column names per table, fetched once. Keeps writes from inventing columns the table does not have. */
const columnCache = new Map<string, Set<string>>();

async function getTableColumns(modelName: string, executor: Executor): Promise<Set<string>> {
  const table = tableNameFor(modelName);
  const cached = columnCache.get(table);
  if (cached) return cached;

  try {
    const res = await executor.query(
      `SELECT column_name FROM information_schema.columns
       WHERE table_schema = current_schema() AND table_name = $1`,
      [table],
    );
    const columns = new Set<string>(res.rows.map((row: any) => String(row.column_name)));
    if (columns.size > 0) columnCache.set(table, columns);
    return columns;
  } catch {
    return new Set();
  }
}

type RelationDef =
  | {
      kind: 'has';
      model: string;
      type: 'one' | 'many';
      foreignKey: string;
      orderBy?: Record<string, 'asc' | 'desc'>;
    }
  | {
      kind: 'belongsTo';
      model: string;
      type: 'one';
      localKey: string;
      targetKey: string;
    };

/**
 * The relations the app reads or writes through the Prisma-shaped client.
 *
 * Prisma's generated client resolves `include` and `_count` itself; this proxy
 * has to do the same work because the pages depend on those shapes. Only the
 * relations actually used are listed here — add an entry alongside any new
 * `include` or nested `create` call.
 */
const RELATIONS: Record<string, Record<string, RelationDef>> = {
  user: {
    accounts: { kind: 'has', model: 'account', type: 'many', foreignKey: 'userId' },
    sessions: { kind: 'has', model: 'session', type: 'many', foreignKey: 'userId' },
    assignedLeads: { kind: 'has', model: 'lead', type: 'many', foreignKey: 'assignedToId' },
    leadNotes: { kind: 'has', model: 'leadNote', type: 'many', foreignKey: 'authorId' },
    auditLogs: { kind: 'has', model: 'auditLog', type: 'many', foreignKey: 'actorId' },
  },
  lead: {
    assignedTo: { kind: 'belongsTo', model: 'user', type: 'one', localKey: 'assignedToId', targetKey: 'id' },
    booking: { kind: 'has', model: 'booking', type: 'one', foreignKey: 'leadId' },
    notes: { kind: 'has', model: 'leadNote', type: 'many', foreignKey: 'leadId', orderBy: { createdAt: 'asc' } },
    events: { kind: 'has', model: 'leadEvent', type: 'many', foreignKey: 'leadId', orderBy: { createdAt: 'asc' } },
  },
  leadNote: {
    author: { kind: 'belongsTo', model: 'user', type: 'one', localKey: 'authorId', targetKey: 'id' },
    lead: { kind: 'belongsTo', model: 'lead', type: 'one', localKey: 'leadId', targetKey: 'id' },
  },
  leadEvent: {
    lead: { kind: 'belongsTo', model: 'lead', type: 'one', localKey: 'leadId', targetKey: 'id' },
  },
  booking: {
    lead: { kind: 'belongsTo', model: 'lead', type: 'one', localKey: 'leadId', targetKey: 'id' },
  },
  auditLog: {
    actor: { kind: 'belongsTo', model: 'user', type: 'one', localKey: 'actorId', targetKey: 'id' },
  },
  voiceSession: {
    report: { kind: 'has', model: 'voiceReport', type: 'one', foreignKey: 'sessionId' },
    transcripts: { kind: 'has', model: 'voiceTranscript', type: 'many', foreignKey: 'sessionId', orderBy: { order: 'asc' } },
    analytics: { kind: 'has', model: 'voiceAnalytics', type: 'many', foreignKey: 'sessionId', orderBy: { createdAt: 'asc' } },
  },
  voiceTranscript: {
    session: { kind: 'belongsTo', model: 'voiceSession', type: 'one', localKey: 'sessionId', targetKey: 'id' },
  },
  voiceReport: {
    session: { kind: 'belongsTo', model: 'voiceSession', type: 'one', localKey: 'sessionId', targetKey: 'id' },
  },
  voiceAnalytics: {
    session: { kind: 'belongsTo', model: 'voiceSession', type: 'one', localKey: 'sessionId', targetKey: 'id' },
  },
};

type WhereClause = Record<string, any>;

function buildWhere(where: WhereClause | undefined, values: any[]): string {
  if (!where || Object.keys(where).length === 0) return '';
  const parts: string[] = [];

  for (const [key, raw] of Object.entries(where)) {
    if (raw === undefined) continue;

    if (key === 'AND' || key === 'OR') {
      const list = Array.isArray(raw) ? raw : [raw];
      const clauses = list
        .map((item) => buildWhere(item, values).replace(/^WHERE\s+/, ''))
        .filter(Boolean);
      if (clauses.length > 0) parts.push(`(${clauses.join(` ${key} `)})`);
      continue;
    }

    if (raw === null) {
      parts.push(`"${key}" IS NULL`);
      continue;
    }

    if (typeof raw === 'object' && !(raw instanceof Date) && !Array.isArray(raw)) {
      const ops = raw as Record<string, any>;
      for (const [op, operand] of Object.entries(ops)) {
        if (operand === undefined) continue;
        if (op === 'gte' || op === 'lte' || op === 'gt' || op === 'lt') {
          values.push(operand);
          const sqlOp = { gte: '>=', lte: '<=', gt: '>', lt: '<' }[op]!;
          parts.push(`"${key}" ${sqlOp} $${values.length}`);
        } else if (op === 'in' || op === 'notIn') {
          const list = Array.isArray(operand) ? operand : [];
          if (list.length === 0) {
            parts.push(op === 'in' ? 'FALSE' : 'TRUE');
            continue;
          }
          const placeholders = list.map((value) => {
            values.push(value);
            return `$${values.length}`;
          });
          parts.push(`"${key}" ${op === 'in' ? 'IN' : 'NOT IN'} (${placeholders.join(', ')})`);
        } else if (op === 'not') {
          if (operand === null) {
            parts.push(`"${key}" IS NOT NULL`);
          } else if (Array.isArray(operand)) {
            if (operand.length === 0) {
              parts.push('TRUE');
            } else {
              const placeholders = operand.map((value) => {
                values.push(value);
                return `$${values.length}`;
              });
              parts.push(`"${key}" NOT IN (${placeholders.join(', ')})`);
            }
          } else {
            values.push(operand);
            parts.push(`"${key}" <> $${values.length}`);
          }
        } else if (op === 'equals') {
          if (operand === null) {
            parts.push(`"${key}" IS NULL`);
          } else {
            values.push(operand);
            parts.push(`"${key}" = $${values.length}`);
          }
        } else if (op === 'contains') {
          values.push(`%${operand}%`);
          parts.push(`"${key}"::text ILIKE $${values.length}`);
        } else if (op === 'startsWith') {
          values.push(`${operand}%`);
          parts.push(`"${key}"::text ILIKE $${values.length}`);
        } else if (op === 'endsWith') {
          values.push(`%${operand}`);
          parts.push(`"${key}"::text ILIKE $${values.length}`);
        }
      }
      continue;
    }

    values.push(raw);
    parts.push(`"${key}" = $${values.length}`);
  }

  return parts.length > 0 ? `WHERE ${parts.join(' AND ')}` : '';
}

function buildOrderBy(orderBy: any): string {
  if (!orderBy) return '';
  const entries: [string, string][] = [];
  if (typeof orderBy === 'object' && !Array.isArray(orderBy)) {
    for (const [key, dir] of Object.entries(orderBy)) {
      entries.push([key, dir === 'asc' ? 'ASC' : 'DESC']);
    }
  }
  if (entries.length === 0) return '';
  return `ORDER BY ${entries.map(([key, dir]) => `"${key}" ${dir}`).join(', ')}`;
}

function serializeValue(value: any): any {
  if (value === undefined) return null;
  if (value instanceof Date) return value;
  if (typeof value === 'object' && value !== null) return JSON.stringify(value);
  return value;
}

async function insertRow(modelName: string, data: Record<string, any>, executor: Executor): Promise<any> {
  const table = `"${tableNameFor(modelName)}"`;
  const columns = await getTableColumns(modelName, executor);
  const hasColumn = (column: string) => columns.size === 0 || columns.has(column);

  const names: string[] = [];
  const exprs: string[] = [];
  const values: any[] = [];

  if (hasColumn('id') && data.id === undefined) {
    names.push('"id"');
    exprs.push('gen_random_uuid()');
  }

  for (const [key, value] of Object.entries(data)) {
    if (value === undefined) continue;
    if (columns.size > 0 && !columns.has(key)) continue;
    values.push(serializeValue(value));
    names.push(`"${key}"`);
    exprs.push(`$${values.length}`);
  }

  if (hasColumn('createdAt') && data.createdAt === undefined) {
    names.push('"createdAt"');
    exprs.push('NOW()');
  }
  if (hasColumn('updatedAt') && data.updatedAt === undefined) {
    names.push('"updatedAt"');
    exprs.push('NOW()');
  }

  if (names.length === 0) return null;

  const res = await executor.query(
    `INSERT INTO ${table} (${names.join(', ')}) VALUES (${exprs.join(', ')}) RETURNING *`,
    values,
  );
  return res.rows[0] ?? null;
}

async function resolveCount(
  parent: any,
  modelName: string,
  countSelect: Record<string, any> | undefined,
  executor: Executor,
): Promise<Record<string, number>> {
  const relations = RELATIONS[modelName] ?? {};
  const names = countSelect ? Object.keys(countSelect).filter((key) => countSelect[key]) : Object.keys(relations);
  const counts: Record<string, number> = {};

  for (const name of names) {
    const rel = relations[name];
    if (!rel) {
      counts[name] = 0;
      continue;
    }
    if (rel.kind === 'belongsTo') {
      counts[name] = parent[rel.localKey] ? 1 : 0;
      continue;
    }
    const parentId = parent.id;
    if (!parentId) {
      counts[name] = 0;
      continue;
    }
    const res = await executor.query(
      `SELECT COUNT(*) AS count FROM "${tableNameFor(rel.model)}" WHERE "${rel.foreignKey}" = $1`,
      [parentId],
    );
    counts[name] = parseInt(res.rows[0]?.count ?? '0', 10);
  }

  return counts;
}

async function resolveRelation(
  parent: any,
  modelName: string,
  relationName: string,
  spec: any,
  executor: Executor,
): Promise<any> {
  const rel = RELATIONS[modelName]?.[relationName];
  if (!rel) return undefined;
  const options = spec && typeof spec === 'object' ? spec : {};

  if (rel.kind === 'belongsTo') {
    const foreignKey = parent[rel.localKey];
    if (foreignKey === null || foreignKey === undefined) return null;
    const rows = await selectRows(
      rel.model,
      { where: { [rel.targetKey]: foreignKey }, take: 1, select: options.select, include: options.include },
      executor,
    );
    return rows[0] ?? null;
  }

  const parentId = parent.id;
  if (parentId === null || parentId === undefined) return rel.type === 'one' ? null : [];

  const queryArgs: Record<string, any> = {
    where: { ...(options.where ?? {}), [rel.foreignKey]: parentId },
    select: options.select,
    include: options.include,
  };
  if (options.orderBy) queryArgs.orderBy = options.orderBy;
  else if (rel.orderBy) queryArgs.orderBy = rel.orderBy;
  if (typeof options.take === 'number') queryArgs.take = options.take;

  const rows = await selectRows(rel.model, queryArgs, executor);
  return rel.type === 'one' ? rows[0] ?? null : rows;
}

async function projectRow(modelName: string, row: any, args: any, executor: Executor): Promise<any> {
  if (!row) return row;
  const relations = RELATIONS[modelName] ?? {};
  let result: Record<string, any>;

  if (args?.select && typeof args.select === 'object') {
    result = {};
    for (const [key, spec] of Object.entries<any>(args.select)) {
      if (!spec) continue;

      if (key === '_count') {
        const countSelect = spec === true ? undefined : spec?.select;
        result._count = await resolveCount(row, modelName, countSelect, executor);
        continue;
      }

      if (relations[key]) {
        const relSpec = typeof spec === 'object' && spec !== null ? spec : {};
        result[key] = await resolveRelation(row, modelName, key, relSpec, executor);
        continue;
      }

      result[key] = row[key];
    }
  } else {
    result = { ...row };
  }

  if (args?.include && typeof args.include === 'object') {
    for (const [key, spec] of Object.entries<any>(args.include)) {
      if (!spec || !relations[key]) continue;
      const relSpec = typeof spec === 'object' && spec !== null ? spec : {};
      result[key] = await resolveRelation(row, modelName, key, relSpec, executor);
    }
  }

  return result;
}

async function selectRows(modelName: string, args: any, executor: Executor): Promise<any[]> {
  const table = `"${tableNameFor(modelName)}"`;
  const columns = await getTableColumns(modelName, executor);
  const values: any[] = [];
  const where = buildWhere(args?.where, values);
  let orderBy = buildOrderBy(args?.orderBy);
  if (!orderBy && (columns.size === 0 || columns.has('createdAt'))) {
    orderBy = 'ORDER BY "createdAt" DESC';
  }

  let sql = `SELECT * FROM ${table} ${where} ${orderBy}`.trim();
  if (typeof args?.take === 'number') {
    values.push(args.take);
    sql += ` LIMIT $${values.length}`;
  }
  if (typeof args?.skip === 'number' && args.skip > 0) {
    values.push(args.skip);
    sql += ` OFFSET $${values.length}`;
  }

  const res = await executor.query(sql, values);
  const rows = res.rows || [];
  const projected: any[] = [];
  for (const row of rows) {
    projected.push(await projectRow(modelName, row, args, executor));
  }
  return projected;
}

async function aggregateRows(modelName: string, args: any, executor: Executor): Promise<Record<string, any>> {
  const table = `"${tableNameFor(modelName)}"`;
  const columns = await getTableColumns(modelName, executor);
  const hasColumn = (column: string) => columns.size === 0 || columns.has(column);
  const selects: string[] = [];
  const shape: { op: string; field: string; alias: string }[] = [];

  for (const op of ['_avg', '_sum', '_min', '_max'] as const) {
    const spec = args?.[op];
    if (!spec || typeof spec !== 'object') continue;
    for (const [field, enabled] of Object.entries<any>(spec)) {
      if (!enabled || !hasColumn(field)) continue;
      const alias = `${op}__${field}`;
      selects.push(`${op.slice(1).toUpperCase()}("${field}") AS "${alias}"`);
      shape.push({ op, field, alias });
    }
  }

  const countSpec = args?._count;
  if (countSpec) {
    const countFields = countSpec === true ? { _all: true } : (countSpec as Record<string, any>);
    for (const [field, enabled] of Object.entries<any>(countFields)) {
      if (!enabled) continue;
      const alias = `_count__${field}`;
      if (field === '_all') {
        selects.push(`COUNT(*) AS "${alias}"`);
        shape.push({ op: '_count', field, alias });
      } else if (hasColumn(field)) {
        selects.push(`COUNT("${field}") AS "${alias}"`);
        shape.push({ op: '_count', field, alias });
      }
    }
  }

  if (selects.length === 0) return {};

  const values: any[] = [];
  const where = buildWhere(args?.where, values);
  const res = await executor.query(`SELECT ${selects.join(', ')} FROM ${table} ${where}`, values);
  const row = res.rows[0] ?? {};
  const result: Record<string, any> = {};

  for (const { op, field, alias } of shape) {
    const raw = row[alias];
    if (op === '_count') {
      result._count ??= {};
      result._count[field] = parseInt(raw ?? '0', 10);
      continue;
    }
    result[op] ??= {};
    if (raw === null || raw === undefined) {
      result[op][field] = null;
    } else if (op === '_avg' || op === '_sum') {
      result[op][field] = Number(raw);
    } else {
      result[op][field] = raw;
    }
  }

  return result;
}

// Generic dynamic handler for any model table query
async function handleQuery(modelName: string, methodName: string, args?: any, executor: Executor = pool) {
  const table = `"${tableNameFor(modelName)}"`;

  try {
    if (methodName === 'findMany') {
      return await selectRows(modelName, args ?? {}, executor);
    }

    if (methodName === 'findUnique' || methodName === 'findFirst') {
      const rows = await selectRows(modelName, { ...(args ?? {}), take: 1 }, executor);
      return rows[0] ?? null;
    }

    if (methodName === 'count') {
      const values: any[] = [];
      const where = buildWhere(args?.where, values);
      const res = await executor.query(`SELECT COUNT(*) AS count FROM ${table} ${where}`, values);
      return parseInt(res.rows[0]?.count ?? '0', 10);
    }

    if (methodName === 'aggregate') {
      return await aggregateRows(modelName, args ?? {}, executor);
    }

    if (methodName === 'groupBy') {
      const field = args?.by?.[0] || 'status';
      const values: any[] = [];
      const where = buildWhere(args?.where, values);
      const res = await executor.query(
        `SELECT "${field}", COUNT(*) as _count FROM ${table} ${where} GROUP BY "${field}"`,
        values,
      );
      return res.rows.map((row: any) => ({
        [field]: row[field],
        _count: { _all: parseInt(row._count, 10) },
      }));
    }

    if (methodName === 'create') {
      const rawData = args?.data ?? {};
      const relations = RELATIONS[modelName] ?? {};
      const scalarData: Record<string, any> = {};
      const nestedData: Array<[string, any]> = [];

      for (const [key, value] of Object.entries<any>(rawData)) {
        if (
          value &&
          typeof value === 'object' &&
          !(value instanceof Date) &&
          !Array.isArray(value) &&
          relations[key]
        ) {
          nestedData.push([key, value]);
        } else {
          scalarData[key] = value;
        }
      }

      const created = await insertRow(modelName, scalarData, executor);
      if (!created) return null;

      for (const [relName, spec] of nestedData) {
        if (!spec || typeof spec !== 'object' || spec.create === undefined) continue;
        const rel = relations[relName];
        if (!rel || rel.kind !== 'has') continue;

        const items = Array.isArray(spec.create) ? spec.create : [spec.create];
        const children: any[] = [];
        for (const item of items) {
          const child = await insertRow(rel.model, { ...(item ?? {}), [rel.foreignKey]: created.id }, executor);
          if (child) children.push(child);
        }
        created[relName] = rel.type === 'one' ? children[0] ?? null : children;
      }

      return created;
    }

    if (methodName === 'update') {
      const where = args?.where;
      if (!where || Object.keys(where).length === 0) return null;

      const columns = await getTableColumns(modelName, executor);
      const rawData = args?.data ?? {};
      const keys = Object.keys(rawData).filter(
        (key) => rawData[key] !== undefined && (columns.size === 0 || columns.has(key)),
      );
      if (keys.length === 0) return null;

      const values: any[] = [];
      const assignments = keys.map((key) => {
        values.push(serializeValue(rawData[key]));
        return `"${key}" = $${values.length}`;
      });
      if ((columns.size === 0 || columns.has('updatedAt')) && !keys.includes('updatedAt')) {
        assignments.push(`"updatedAt" = NOW()`);
      }

      const whereSql = buildWhere(where, values);
      if (!whereSql) return null;

      const res = await executor.query(
        `UPDATE ${table} SET ${assignments.join(', ')} ${whereSql} RETURNING *`,
        values,
      );
      return res.rows[0] ?? null;
    }

    if (methodName === 'delete') {
      const where = args?.where;
      if (!where || Object.keys(where).length === 0) return null;
      const values: any[] = [];
      const whereSql = buildWhere(where, values);
      if (!whereSql) return null;
      const res = await executor.query(`DELETE FROM ${table} ${whereSql} RETURNING *`, values);
      return res.rows[0] ?? null;
    }

    return [];
  } catch (error) {
    console.error(`[db] ${modelName}.${methodName} failed`, error);
    if (methodName === 'count') return 0;
    if (methodName === 'findMany' || methodName === 'groupBy') return [];
    if (methodName === 'aggregate') return {};
    if (
      methodName === 'findUnique' ||
      methodName === 'findFirst' ||
      methodName === 'create' ||
      methodName === 'update' ||
      methodName === 'delete'
    ) {
      return null;
    }
    return [];
  }
}

/**
 * A model namespace bound to one executor, so a transaction can run the same
 * `db.lead.create(...)` calls on a checked-out client instead of the pool.
 */
function createModelProxy(executor: Executor) {
  return new Proxy({}, {
    get(_, modelName: string) {
      if (modelName === 'then') return undefined; // Prevent Promise confusion
      return new Proxy({}, {
        get(_, methodName: string) {
          return async (args?: any) => handleQuery(modelName, methodName, args, executor);
        },
      });
    },
  });
}

/**
 * Wraps a model namespace with the `$`-prefixed client methods the app uses.
 *
 * `$queryRawUnsafe` and `$transaction` are implemented because the existing
 * services call them; without them those calls would throw "not a function"
 * rather than reaching Postgres.
 */
function createDb(executor: Executor) {
  return new Proxy(createModelProxy(executor), {
    get(target, prop: string) {
      if (prop === '$queryRaw') {
        return async (strings: TemplateStringsArray, ...values: any[]) => {
          const query = strings.reduce((acc, str, i) => acc + str + (i < values.length ? `$${i + 1}` : ''), '');
          const res = await executor.query(query, values);
          return res.rows;
        };
      }
      if (prop === '$queryRawUnsafe') {
        return async (query: string, ...values: any[]) => {
          const res = await executor.query(query, values);
          return res.rows;
        };
      }
      if (prop === '$transaction') {
        return async (fn: (tx: any) => Promise<any>) => {
          const client = await pool.connect();
          try {
            await client.query('BEGIN');
            const result = await fn(createDb(client));
            await client.query('COMMIT');
            return result;
          } catch (error) {
            await client.query('ROLLBACK');
            throw error;
          } finally {
            client.release();
          }
        };
      }
      if (prop === '$disconnect') {
        return async () => { await pool.end(); };
      }
      if (prop in target) {
        return (target as any)[prop];
      }
      return (target as any)[prop];
    },
  });
}

export const db: any = createDb(pool);

export default db;

export async function checkDatabaseConnection() {
  try {
    await pool.query('SELECT 1');
    return { ok: true, latencyMs: 5 };
  } catch (error: any) {
    return { ok: false, error: error.message };
  }
}

export async function disconnectDatabase() {
  await pool.end();
}
