# Authentication

Magic-link sign-in, invite-only, database-backed sessions, three roles
(OWNER/ADMIN/EDITOR). This document describes what is actually built - not a
plan, not a later sprint. If something below doesn't match the code, the code
is right and this file needs fixing.

## Files

| File | Role |
|---|---|
| `src/auth.config.ts` | Edge-safe config (pages, cookies, session policy). Imported by middleware. No Prisma, no Node APIs. |
| `src/auth.ts` | Full config: Prisma adapter, the magic-link provider, the `signIn`/`session`/`redirect` callbacks. Node runtime only. |
| `src/middleware.ts` | Cookie-presence redirect for `/admin/*` and `/login`. A routing convenience, **not** the security boundary. |
| `src/server/auth/rbac.ts` | The real boundary. `requireSession`/`requirePermission`/`requireRole`, called from every protected page, action and route handler. |
| `src/lib/permissions.ts` | The permission model (`Permission` union, `PERMISSIONS` matrix, `can()`/`hasRole()`). Not `server-only` - the sidebar reads it too. |
| `src/server/auth/env-check.ts` | Boot-time advisory checks (`AUTH_SECRET`, `AUTH_URL`, `RESEND_API_KEY`, `EMAIL_FROM`). Logs, never throws. |
| `src/server/auth/dev-diagnostics.ts` | Development-only, per-request readout of what a sign-in attempt did. Structurally inert in production - see below. |
| `src/instrumentation.ts` | Calls `assertEnv()` and `checkAuthEnvironment()` once, when the server boots. |
| `src/app/(auth)/login/actions.ts` | `requestMagicLink` server action. The anti-enumeration boundary for the request flow. |
| `src/app/(auth)/login/page.tsx` | Login page. Maps Auth.js `?error=` codes to plain-language messages. |
| `src/components/auth/LoginForm.tsx` | The form itself (`useActionState`, works without JS). |
| `src/components/auth/DevAuthPanel.tsx` | Renders the development-mode readout when `LoginState.dev` is present. |
| `src/server/email/client.ts` | Outbound mail. Resend over `fetch`, with a documented no-provider fallback. |

## The flow

1. Visitor submits an email on `/login`. `requestMagicLink` validates it and calls Auth.js's `signIn('magic-link', { redirect: false })`.
2. Auth.js's `signIn` callback (`src/auth.ts`) looks the address up. Unknown or `isActive: false` → returns `false`, refused **before** anything is generated or sent.
3. If the account is real and active: `@auth/core` generates a token and calls our `sendVerificationRequest` concurrently with the adapter storing that token's hash. Not two sequential steps - see the comment in `auth.ts` if that surprises you, because it surprised the previous version of this doc.
4. `sendVerificationRequest` composes the magic-link email and calls `sendEmail`. With `RESEND_API_KEY` set, it posts to Resend; without it, it logs the message (including the URL) at `warn` level and reports success anyway - see [Development mode](#development-mode).
5. The login page always shows "Check your inbox," for a known address and an unknown one alike. That indistinguishability is the entire anti-enumeration property - see [Anti-enumeration](#anti-enumeration-this-is-not-a-bug).
6. Visitor clicks the link → `GET /api/auth/callback/magic-link`. Auth.js validates the token (exists, unexpired, unused - each single-use), runs the `signIn` callback again (re-checks `isActive`, in case the account was disabled in between), creates a `Session` row, sets the session cookie, and redirects to `callbackUrl` (default `/admin`).
7. The `session` callback copies `id`/`role`/`isActive` from the live `User` row onto `session.user` on every subsequent request, so a role change or deactivation takes effect on the very next request, not at some future token refresh.
8. Every `/admin` page and server action calls `requirePermission`/`requireSession` itself (`src/server/auth/rbac.ts`). Middleware's cookie check is a UX shortcut, never the enforcement.

## Anti-enumeration: this is not a bug

`requestMagicLink` returns `{status: 'sent'}` for an address with no account,
an inactive account, and a real active one, indistinguishably. This is
deliberate: a form that says "no account found" is an oracle for discovering
which addresses have admin access. Genuine failures - the database is
unreachable, the email provider rejected the request - are still surfaced,
because those happen identically regardless of which address was submitted,
so exposing them leaks nothing about account existence. See the comment above
`requestMagicLink` in `login/actions.ts` for exactly which `AuthError` shapes
count as "genuine failure" versus "deliberate refusal" - they arrive from
Auth.js as the *same* error type (`AccessDenied`) and are told apart by
inspecting `error.cause`.

## Development mode

**Condition:** `NODE_ENV=development` and no `RESEND_API_KEY` set. Nothing
else. Not "always in development" - if you configure a real Resend key
locally, the app behaves exactly like production and no panel appears.

**What you get:** the login page's "Check your inbox" screen additionally
renders a `Development mode` panel with:
- the checkpoints the sign-in attempt actually hit (user found, token
  generated, email logged or sent),
- an **Open login link** button and a **Copy login link** button, sourced
  directly from the one-time URL that would otherwise only be visible in the
  terminal log.

**Why this is safe:** the panel's data (`LoginState.dev`) is populated
server-side by `withDevAuthCapture()` in
`src/server/auth/dev-diagnostics.ts`, which is a hard `if (!isDevelopment())
return` at the top of every write path - there is no flag, query parameter,
or client-side check that can turn it on outside development, and the
AsyncLocalStorage frame it uses is scoped to the single `signIn()` call that
created it, so one request's link can never leak into another's response.

**Terminal fallback still works.** The dev panel is additive. If you're
running headless, or prefer the terminal, `src/server/email/client.ts` still
logs the full message (including the URL) at `warn` level exactly as before.

## Email configuration

| Variable | Required | Effect when unset |
|---|---|---|
| `RESEND_API_KEY` | No | Email is logged instead of sent (`isEmailConfigured()` returns `false`). Development: the login page's dev panel appears. Production: `checkAuthEnvironment()` logs an `error`-level boot warning, because no mail will reach anyone. |
| `EMAIL_FROM` | No | Defaults to `Vantage <onboarding@resend.dev>`, Resend's shared sandbox address. Fine for testing; `checkAuthEnvironment()` warns if this is still the default in production. |
| `AUTH_SECRET` | Recommended | Auth.js falls back to an ephemeral secret that changes on every restart, invalidating every session cookie when it does. Generate one with `npx auth secret`. |
| `AUTH_URL` | Recommended in production | `trustHost: true` is set, so Auth.js infers the origin from request headers behind a trusted proxy - but an explicit value makes magic-link callback URLs predictable rather than inferred. |

All four are read through `src/server/env.ts` (Zod-validated, lazy) and
checked again at boot by `src/server/auth/env-check.ts` via
`src/instrumentation.ts`. Neither check can put the app in a broken silent
state: `env.ts`'s only hard failure is a missing/malformed `DATABASE_URL`
(unchanged by this work), and everything auth-specific here is a loud log
line, never a thrown error, because breaking `next build`/`next dev` with no
secrets configured is a regression this project has deliberately avoided
since Sprint 1.

## How to enable Resend

1. Create an API key at [resend.com/api-keys](https://resend.com/api-keys).
2. Verify a sending domain at [resend.com/domains](https://resend.com/domains) - Resend's sandbox address (`onboarding@resend.dev`) will not deliver to arbitrary recipients.
3. Add to the environment (`.env.local` for development; the host's environment settings in production):
   ```
   RESEND_API_KEY="re_xxxxxxxxxxxxxxxxxxxx"
   EMAIL_FROM="Vantage <hello@yourdomain.com>"
   ```
4. Restart the dev server (env vars are read at process start). The next magic link is a real send, and the development panel stops appearing, because there's nothing left for it to show you.

## How local login works, in practice

1. `npm run dev`, no `RESEND_API_KEY` needed.
2. Go to `/login`, submit one of the seeded addresses (see below).
3. The terminal logs the magic-link URL at `warn` level, **and** the page itself shows the development panel with the same link one click away.
4. Click **Open login link**. You land on `/admin`, signed in with that account's real role.
5. To test another role, sign out (`UserMenu` → sign out, which deletes the session row) and repeat with a different seeded address.

## Adding a new administrator

There is no admin UI for this yet (`users:manage` exists as a permission;
no `/admin/users` route is built - see the top-level README's roadmap). Two
ways to grant access today:

- **Before first run / re-seeding:** `ADMIN_EMAIL="you@yourdomain.com" npm run db:seed` upserts that address as `OWNER`. Note `db:seed` also clears and rebuilds the lead/booking tables - do not run it against a database with real submissions you want to keep.
- **Any other time:** insert a `User` row directly (Prisma Studio - `npm run db:studio` - or a one-off script). Required fields: `email` (unique, lowercase), `role` (`OWNER`/`ADMIN`/`EDITOR`), `isActive: true`. No password to set; the first magic-link sign-in stamps `emailVerified` automatically.

## Seeded accounts (development database)

`prisma/seed.ts` upserts three accounts on every `db:seed` run (upsert, not
create - re-running never orphans an existing session):

| Role | Email |
|---|---|
| OWNER | `owner@vantagestudio.com` (or `ADMIN_EMAIL` if set) |
| ADMIN | `admin@vantagestudio.com` |
| EDITOR | `editor@vantagestudio.com` |

All three are created `isActive: true`. `emailVerified` starts `null` and is
stamped by Auth.js automatically on that account's first successful sign-in -
a null value here means "hasn't signed in yet," not "broken."
