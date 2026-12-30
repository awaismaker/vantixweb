import 'dotenv/config';

/**
 * Prisma CLI configuration.
 *
 * The CLI only ever performs schema operations - migrate, db push, studio,
 * introspection - and all of those need a *direct* connection.
 *
 * Managed Postgres providers (Neon, Supabase) put PgBouncer in transaction
 * pooling mode in front of the database. In that mode a connection is handed
 * back to the pool between statements, so session-scoped state does not
 * survive: migrations cannot hold their advisory lock, and `CREATE TYPE` +
 * `CREATE TABLE` in one migration can land on different backends. The failures
 * are intermittent and confusing, which is worse than a clean error.
 *
 * DIRECT_DATABASE_URL therefore wins here. The application itself keeps using
 * the pooled DATABASE_URL, which is the right choice for short serverless
 * queries.
 */
const migrationUrl = process.env['DIRECT_DATABASE_URL'] ?? process.env['DATABASE_URL'];

export default {
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'tsx prisma/seed.ts',
  },
  ...(migrationUrl ? { datasource: { url: migrationUrl } } : {}),
};
