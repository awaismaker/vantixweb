import 'server-only';

/**
 * Structured logging.
 *
 * Deliberately dependency-free. Pino and Winston are excellent, but both pull
 * transports and worker threads that are awkward in serverless and edge
 * runtimes, and everything this application needs is a level filter, a JSON
 * formatter and redaction. If we later ship to a log aggregator that wants a
 * specific shape, this is one file to change.
 *
 * Output format is chosen by environment, because the two audiences differ:
 *  - development: one readable line per event, for a human reading a terminal.
 *  - production:  one JSON object per line, for a machine to index. Vercel,
 *                 CloudWatch and Datadog all parse this without configuration.
 */

const LEVELS = { error: 0, warn: 1, info: 2, debug: 3 } as const;

export type LogLevel = keyof typeof LEVELS;
export type LogContext = Record<string, unknown>;

/**
 * Keys whose values are replaced with '[redacted]' anywhere in a log payload.
 *
 * Logs get shipped to third parties, retained beyond our own retention window,
 * and read by people who have no need to see a visitor's message. Redaction is
 * applied at the logger rather than at each call site because relying on every
 * future caller to remember is how PII ends up in a log aggregator.
 */
const REDACTED_KEYS = new Set([
  'password',
  'token',
  'secret',
  'authorization',
  'cookie',
  'apikey',
  'api_key',
  'databaseurl',
  'database_url',
  'connectionstring',
  'email',
  'phone',
  'message',
  'ip',
  'iphash',
]);

const MAX_DEPTH = 6;

function redact(value: unknown, depth = 0): unknown {
  if (depth > MAX_DEPTH) return '[max depth]';
  if (value === null || typeof value !== 'object') return value;
  if (value instanceof Date) return value.toISOString();
  if (value instanceof Error) {
    return { name: value.name, message: value.message, stack: value.stack };
  }
  if (Array.isArray(value)) return value.map((item) => redact(item, depth + 1));

  const output: Record<string, unknown> = {};
  for (const [key, nested] of Object.entries(value as Record<string, unknown>)) {
    output[key] = REDACTED_KEYS.has(key.toLowerCase()) ? '[redacted]' : redact(nested, depth + 1);
  }
  return output;
}

/**
 * Read directly from process.env rather than through the validated `env`
 * module. The logger must work while reporting that env validation itself
 * failed, so it cannot depend on validation having succeeded.
 */
function activeLevel(): LogLevel {
  const configured = process.env.LOG_LEVEL as LogLevel | undefined;
  if (configured && configured in LEVELS) return configured;
  return process.env.NODE_ENV === 'development' ? 'debug' : 'info';
}

const isPretty = process.env.NODE_ENV === 'development';

const COLOURS: Record<LogLevel, string> = {
  error: '\x1b[31m',
  warn: '\x1b[33m',
  info: '\x1b[36m',
  debug: '\x1b[90m',
};

function emit(level: LogLevel, scope: string, msg: string, context?: LogContext) {
  if (LEVELS[level] > LEVELS[activeLevel()]) return;

  const payload = context ? (redact(context) as LogContext) : undefined;
  // console is the correct transport here: every serverless platform captures
  // stdout/stderr, and anything else would need a flush strategy.
  const sink = level === 'error' ? console.error : level === 'warn' ? console.warn : console.log;

  if (isPretty) {
    const detail = payload && Object.keys(payload).length ? ` ${JSON.stringify(payload)}` : '';
    sink(`${COLOURS[level]}${level.padEnd(5)}\x1b[0m \x1b[1m${scope}\x1b[0m ${msg}${detail}`);
    return;
  }

  sink(JSON.stringify({ level, scope, msg, time: new Date().toISOString(), ...payload }));
}

export type Logger = {
  error: (msg: string, context?: LogContext) => void;
  warn: (msg: string, context?: LogContext) => void;
  info: (msg: string, context?: LogContext) => void;
  debug: (msg: string, context?: LogContext) => void;
  /** Derive a logger with a narrower scope, e.g. `log.child('lead.create')`. */
  child: (scope: string) => Logger;
};

export function createLogger(scope = 'app'): Logger {
  return {
    error: (msg, context) => emit('error', scope, msg, context),
    warn: (msg, context) => emit('warn', scope, msg, context),
    info: (msg, context) => emit('info', scope, msg, context),
    debug: (msg, context) => emit('debug', scope, msg, context),
    child: (child) => createLogger(`${scope}:${child}`),
  };
}

export const logger = createLogger('vantage');
