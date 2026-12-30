import 'server-only';
import { z } from 'zod';

/**
 * Validated environment access.
 *
 * Why this exists: `process.env.FOO` is `string | undefined` everywhere, so a
 * missing or malformed variable surfaces as a confusing runtime failure deep
 * inside a request, often in production, often at night. This module turns that
 * into a single loud failure with an actionable message.
 *
 * Design decisions:
 *
 *  1. `server-only` import. This module reads secrets. The marker package makes
 *     importing it from a Client Component a build error rather than a leak.
 *
 *  2. Validation is lazy, not top-level. Validating at import time would mean
 *     `next build` fails without a database URL, which breaks CI steps that
 *     legitimately have no secrets (lint, typecheck, and building a preview of
 *     purely static pages). Instead the schema is parsed on first property
 *     access and the result memoised, so the failure lands on the first request
 *     that actually needs configuration. `assertEnv()` exists for callers that
 *     genuinely want fail-fast at boot.
 *
 *  3. Server and client variables are separated. Anything not prefixed with
 *     NEXT_PUBLIC_ is unavailable in the browser. Client variables must be
 *     referenced as complete literals (`process.env.NEXT_PUBLIC_SITE_URL`)
 *     because Next replaces them statically at build time - a computed lookup
 *     like `process.env[key]` silently yields undefined in client bundles.
 */

const serverSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),

  DATABASE_URL: z
    .string()
    .min(1, 'DATABASE_URL is required. Copy .env.example to .env.local and set it.')
    .refine(
      (value) => value.startsWith('postgresql://') || value.startsWith('postgres://'),
      'DATABASE_URL must be a PostgreSQL connection string (postgresql://...).',
    ),

  /** Unpooled connection for migrations. Falls back to DATABASE_URL. */
  DIRECT_DATABASE_URL: z.string().optional(),

  /**
   * Optional on purpose. A short or absent salt is worse than no hashing at
   * all, because a hashed IP with a guessable salt reads as anonymised while
   * being trivially reversible. If this is unset, the lead service stores no
   * IP data rather than storing a weak hash.
   */
  LEAD_IP_HASH_SALT: z.string().min(16, 'LEAD_IP_HASH_SALT must be at least 16 characters.').optional(),

  /** Must match the retention period published in /privacy. */
  LEAD_RETENTION_MONTHS: z.coerce.number().int().positive().max(120).default(24),

  LOG_LEVEL: z.enum(['error', 'warn', 'info', 'debug']).optional(),

  /**
   * Signing key for session tokens and CSRF tokens. Auth.js reads AUTH_SECRET
   * from the environment itself; it is declared here so a missing value fails
   * with a useful message instead of an opaque decryption error.
   * Generate: npx auth secret
   */
  AUTH_SECRET: z.string().min(32, 'AUTH_SECRET must be at least 32 characters.').optional(),

  /** Canonical origin for magic-link callback URLs. */
  AUTH_URL: z.string().optional(),

  /**
   * Resend API key. Optional by design: when absent the magic link is written
   * to the server log instead of emailed, so the whole flow is exercisable in
   * development without an email provider. See src/server/email/client.ts.
   */
  RESEND_API_KEY: z.string().startsWith('re_', 'RESEND_API_KEY should start with "re_".').optional(),

  /** From address for outbound mail. Must be a verified Resend domain. */
  EMAIL_FROM: z.string().default('Vantage <onboarding@resend.dev>'),

  /**
   * OpenAI API key, used only server-side to mint short-lived Realtime
   * session tokens (see src/server/voice/realtime/realtime-session.service.ts).
   * The key itself never reaches a browser - optional by the same design as
   * RESEND_API_KEY above: when absent, the token-minting route refuses with
   * a clear error instead of the widget silently pretending to work.
   */
  OPENAI_API_KEY: z.string().startsWith('sk-', 'OPENAI_API_KEY should start with "sk-".').optional(),

  /** Realtime model id. A dedicated variable rather than a hardcoded string, since OpenAI's model names for this API move faster than most - see the doc comment in realtime-session.service.ts. */
  OPENAI_REALTIME_MODEL: z.string().default('gpt-4o-realtime-preview-2024-12-17'),

  /** One of OpenAI's Realtime voice presets. Must sound calm, professional and female per this sprint's brief - see the same doc comment for which presets qualify. */
  OPENAI_REALTIME_VOICE: z.string().default('shimmer'),

  /**
   * Plain Chat Completions model used once per call, after it ends, to turn
   * the transcript into a structured VoiceReport (see
   * src/server/voice/report/extraction.service.ts). Deliberately a
   * different, cheaper model than OPENAI_REALTIME_MODEL - this is one
   * offline extraction pass, not a live conversational turn, so it has no
   * need for a realtime-audio-capable model.
   */
  OPENAI_EXTRACTION_MODEL: z.string().default('gpt-4o-mini'),

  /**
   * Base URL of the local Ollama server the chat assistant (src/app/api/chat/route.ts)
   * talks to. Server-side only - the browser never sees this value, only the
   * streamed response text.
   */
  OLLAMA_BASE_URL: z.string().default('http://localhost:11434'),

  /** Ollama model tag used for the chat assistant. Must already be pulled (`ollama pull <tag>`). */
  OLLAMA_MODEL: z.string().default('qwen2.5:3b'),

  /**
   * Which live-call provider VoiceWidget uses - see src/server/voice/config/voice.config.ts's
   * `PROVIDER` field, the one place this is actually consumed. Both providers ship at once
   * (see src/lib/voice/openai-realtime-provider.ts and livekit-gemini-provider.ts); this only
   * picks which one a visitor's call goes through, so OpenAI stays a real fallback rather than
   * something that has to be re-added later.
   */
  VOICE_PROVIDER: z.enum(['openai', 'livekit-gemini']).default('openai'),

  /**
   * LiveKit project URL, e.g. wss://your-project.livekit.cloud. Used both to mint access tokens
   * server-side (src/server/voice/livekit/livekit-session.service.ts) and, verbatim, as the
   * value the browser connects to directly - LiveKit's own server SDK converts the ws(s)://
   * scheme to http(s):// internally for its REST calls, so one value covers both.
   */
  LIVEKIT_URL: z.string().optional(),

  /** LiveKit Cloud project API key/secret, used only server-side to sign access tokens and dispatch the agent. Never sent to the browser. */
  LIVEKIT_API_KEY: z.string().optional(),
  LIVEKIT_API_SECRET: z.string().optional(),

  // Note: GOOGLE_API_KEY is deliberately NOT declared here. The Next.js app never reads it -
  // only the separately-deployed agent worker (agent/src/agent.ts, its own environment) does.
  // It's documented in .env.example purely as a map of the whole system's required
  // configuration, not because this process needs it to boot.
});

const clientSchema = z.object({
  NEXT_PUBLIC_SITE_URL: z.url('NEXT_PUBLIC_SITE_URL must be an absolute URL.').optional(),
});

type ServerEnv = z.infer<typeof serverSchema>;
type ClientEnv = z.infer<typeof clientSchema>;
type Env = ServerEnv & ClientEnv;

/** Referenced as literals so Next's static replacement can see them. */
const rawClientEnv = {
  NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
};

function formatIssues(issues: z.core.$ZodIssue[]) {
  return issues.map((issue) => `  - ${issue.path.join('.') || '(root)'}: ${issue.message}`).join('\n');
}

let cache: Env | null = null;

function parseEnv(): Env {
  if (cache) return cache;

  // Deliberate bypass for CI steps with no access to secrets. Loud on purpose:
  // a silent bypass in production would be the exact failure this file exists
  // to prevent.
  if (process.env.SKIP_ENV_VALIDATION === '1') {
    if (process.env.NODE_ENV === 'production') {
      throw new Error(
        'SKIP_ENV_VALIDATION must never be set in production - it disables the ' +
          'checks that stop the app booting with a broken configuration.',
      );
    }
    cache = { ...process.env, ...rawClientEnv } as unknown as Env;
    return cache;
  }

  const server = serverSchema.safeParse(process.env);
  const client = clientSchema.safeParse(rawClientEnv);

  if (!server.success || !client.success) {
    const issues = [...(server.success ? [] : server.error.issues), ...(client.success ? [] : client.error.issues)];

    throw new Error(
      `Invalid environment configuration:\n${formatIssues(issues)}\n\n` +
        'See .env.example for the full contract. For a CI step that does not ' +
        'need secrets, set SKIP_ENV_VALIDATION=1.',
    );
  }

  cache = { ...server.data, ...client.data };
  return cache;
}

/**
 * Validated environment. Parsed once, on first access.
 *
 * The Proxy is what makes laziness possible while keeping `env.DATABASE_URL`
 * ergonomics at the call site.
 */
export const env = new Proxy({} as Env, {
  get: (_target, key: string) => parseEnv()[key as keyof Env],
  has: (_target, key: string) => key in parseEnv(),
  ownKeys: () => Reflect.ownKeys(parseEnv()),
  getOwnPropertyDescriptor: (_target, key) =>
    Reflect.getOwnPropertyDescriptor(parseEnv(), key) ?? {
      enumerable: true,
      configurable: true,
    },
});

/** Force validation now. Call from instrumentation for fail-fast at boot. */
export function assertEnv(): void {
  parseEnv();
}

/** Connection string for migrations, which must bypass any connection pooler. */
export function migrationDatabaseUrl(): string {
  const parsed = parseEnv();
  return parsed.DIRECT_DATABASE_URL ?? parsed.DATABASE_URL;
}

export const isProduction = () => parseEnv().NODE_ENV === 'production';
export const isDevelopment = () => parseEnv().NODE_ENV === 'development';
export const isTest = () => parseEnv().NODE_ENV === 'test';
