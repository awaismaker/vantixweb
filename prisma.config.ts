import 'dotenv/config';
import { defineConfig } from 'prisma/config';

/**
 * Prisma CLI configuration.
 *
 * The datasource URL lives in prisma/schema.prisma: `url` uses the pooled
 * DATABASE_URL for the application, and `directUrl` uses DIRECT_DATABASE_URL
 * for migrations and introspection.
 *
 * Managed Postgres providers (Neon, Supabase) put PgBouncer in transaction
 * pooling mode in front of the database. In that mode a connection is handed
 * back to the pool between statements, so session-scoped state does not
 * survive: migrations cannot hold their advisory lock, and `CREATE TYPE` +
 * `CREATE TABLE` in one migration can land on different backends. The failures
 * are intermittent and confusing, which is worse than a clean error.
 *
 * DIRECT_DATABASE_URL therefore wins for schema operations, while the
 * application itself keeps using the pooled DATABASE_URL, which is the right
 * choice for short serverless queries.
 */
export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'tsx prisma/seed.ts',
  },
});
