/**
 * Barrel for the voice assistant's shared types.
 *
 * Nothing in this directory has a `server-only` marker or a runtime import
 * of anything server-only (Prisma client, env, db) - only Prisma's
 * generated enum *values*, which are plain objects safe in a client bundle.
 * That is what makes it safe for both src/server/voice/* services and the
 * src/components/voice/* client components to import from here directly.
 */
export * from './state';
export * from './session';
export * from './transcript';
export * from './report';
export * from './provider';
