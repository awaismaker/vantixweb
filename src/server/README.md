# Server layer

Everything under `src/server` runs on the server only. Each module starts with
`import 'server-only'`, so importing any of it from a Client Component is a
build error rather than a silent secret leak.

## Layout

```
src/server/
├── env.ts                    Zod-validated environment access
├── logger.ts                 Structured logging with PII redaction
├── errors.ts                 Typed application errors + Prisma translation
├── db/
│   └── client.ts             Prisma singleton, pooling, health check
└── services/
    └── lead.service.ts       Lead domain: create, transition, query, purge
```

## The rule that matters

**Business logic lives in `services/`. Nothing else talks to Prisma.**

```
Route Handlers  ─┐
                 ├─→  services/  ─→  db/client  ─→  PostgreSQL
Server Actions  ─┘
```

Route handlers and Server Actions are transport. They parse a request, call a
service, and shape a response. The moment a handler runs its own query, the
retention rule or the audit-event write that the service performs gets silently
skipped on that path — and the two paths drift apart from there.

## Import direction

`src/server` may import from `src/lib` (pure helpers). Nothing in
`src/components` or `src/app` may be imported by `src/server`. The dependency
arrow points one way; when it stops doing so, server code has become
untestable outside Next.

## Generated client

`src/generated/prisma` is produced by `prisma generate` and is **gitignored**.
A fresh clone therefore has no Prisma types until dependencies are installed —
which is why `postinstall` runs `prisma generate`. CI must install dependencies
before typechecking for the same reason.

## Not yet built

Authentication (`src/auth.ts`, `src/server/auth/`), the admin dashboard, email
delivery (`src/server/email/`) and rate limiting (`src/server/security/`) are
built as of Sprint 2/3 - see `src/server/auth/README.md` for how sign-in
actually works. `/api/contact` is fully wired too, kept only as a legacy
compatibility shim for the two Server Actions that replaced it (see
`src/server/services/lead-intake.service.ts`).

Still outstanding: the content models that will eventually replace
`src/data`, and an admin UI for user management (`users:manage` exists as a
permission; nothing calls it yet).
