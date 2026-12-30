import 'server-only';

export type ErrorCode =
  | 'VALIDATION_FAILED'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'RATE_LIMITED'
  | 'DATABASE_UNAVAILABLE'
  | 'DATABASE_ERROR'
  | 'CONFIGURATION_ERROR'
  | 'INTERNAL_ERROR';

export class AppError extends Error {
  readonly code: ErrorCode;
  readonly status: number;
  readonly isOperational: boolean;
  readonly context?: Record<string, unknown>;

  constructor(
    code: ErrorCode,
    message: string,
    options: { status?: number; isOperational?: boolean; context?: Record<string, unknown>; cause?: unknown } = {},
  ) {
    super(message, { cause: options.cause });
    this.name = new.target.name;
    this.code = code;
    this.status = options.status ?? 500;
    this.isOperational = options.isOperational ?? true;
    this.context = options.context;
    Error.captureStackTrace?.(this, new.target);
  }

  toPublic(): { code: ErrorCode; message: string } {
    return this.isOperational
      ? { code: this.code, message: this.message }
      : { code: 'INTERNAL_ERROR', message: 'Something went wrong on our end. Please try again.' };
  }
}

export class ValidationError extends AppError {
  readonly fieldErrors: Record<string, string[]>;

  constructor(message = 'The submitted data is invalid.', fieldErrors: Record<string, string[]> = {}) {
    super('VALIDATION_FAILED', message, { status: 422, context: { fieldErrors } });
    this.fieldErrors = fieldErrors;
  }
}

export class NotFoundError extends AppError {
  constructor(resource: string, id?: string) {
    super('NOT_FOUND', `${resource} not found.`, { status: 404, context: { resource, id } });
  }
}

export class ConflictError extends AppError {
  constructor(message: string, context?: Record<string, unknown>) {
    super('CONFLICT', message, { status: 409, context });
  }
}

export class RateLimitError extends AppError {
  constructor(retryAfterSeconds: number) {
    super('RATE_LIMITED', 'Too many requests. Please wait a moment and try again.', {
      status: 429,
      context: { retryAfterSeconds },
    });
  }
}

export class DatabaseError extends AppError {
  constructor(message: string, options: { cause?: unknown; context?: Record<string, unknown> } = {}) {
    super('DATABASE_ERROR', message, {
      status: 500,
      isOperational: false,
      ...options,
    });
  }
}

export class ConfigurationError extends AppError {
  constructor(message: string) {
    super('CONFIGURATION_ERROR', message, { status: 500, isOperational: false });
  }
}

export function isAppError(error: unknown): error is AppError {
  return error instanceof AppError;
}

type PrismaLikeError = { code?: string; meta?: Record<string, unknown>; message?: string };

function constraintFields(meta: unknown): string | null {
  if (!meta || typeof meta !== 'object' || Array.isArray(meta)) return null;

  try {
    const m = meta as Record<string, unknown>;
    const driverAdapterError = m.driverAdapterError as { cause?: { constraint?: { fields?: unknown } } } | undefined;
    const adapterCause = driverAdapterError?.cause?.constraint?.fields;
    const raw = adapterCause ?? m.target;
    if (!raw) return null;
    
    const list = Array.isArray(raw) ? raw : typeof raw === 'string' ? [raw] : null;
    if (!list || !Array.isArray(list) || list.length === 0) return null;

    return list.map((field) => String(field ?? '').replace(/^"|"$/g, '')).filter(Boolean).join(', ') || null;
  } catch {
    return null;
  }
}

const PRISMA_CODES = {
  UNIQUE_CONSTRAINT: 'P2002',
  FOREIGN_KEY_CONSTRAINT: 'P2003',
  RECORD_NOT_FOUND: 'P2025',
  VALUE_TOO_LONG: 'P2000',
  CANNOT_CONNECT: 'P1001',
  CONNECTION_TIMEOUT: 'P1002',
  DATABASE_DOES_NOT_EXIST: 'P1003',
  AUTHENTICATION_FAILED: 'P1000',
} as const;

export function fromPrismaError(error: unknown, resource = 'Record'): AppError {
  if (isAppError(error)) return error;
  
  try {
    if (!error || typeof error !== 'object') {
      return new DatabaseError('An unexpected database error occurred.', { cause: error });
    }

    const candidate = error as PrismaLikeError & { code?: string };
    const code = typeof candidate?.code === 'string' ? candidate.code : undefined;

    switch (code) {
      case PRISMA_CODES.UNIQUE_CONSTRAINT: {
        const fields = constraintFields(candidate?.meta);
        return new ConflictError(
          fields
            ? `A ${resource.toLowerCase()} with this ${fields} already exists.`
            : `That ${resource.toLowerCase()} already exists.`,
          { fields },
        );
      }
      case PRISMA_CODES.FOREIGN_KEY_CONSTRAINT:
        return new ValidationError('A referenced record does not exist.');
      case PRISMA_CODES.RECORD_NOT_FOUND:
      case '42P01':
      case '42703':
        return new NotFoundError(resource);
      case PRISMA_CODES.VALUE_TOO_LONG:
        return new ValidationError('One of the submitted values is too long.');
      case PRISMA_CODES.CANNOT_CONNECT:
      case PRISMA_CODES.CONNECTION_TIMEOUT:
      case PRISMA_CODES.DATABASE_DOES_NOT_EXIST:
      case PRISMA_CODES.AUTHENTICATION_FAILED:
        return new AppError('DATABASE_UNAVAILABLE', 'The database is unreachable.', {
          status: 503,
          isOperational: false,
          cause: error,
          context: { prismaCode: code },
        });
      default: {
        const msg = candidate && typeof candidate.message === 'string' 
          ? candidate.message 
          : 'An unexpected database error occurred.';
        return new DatabaseError(msg, { cause: error });
      }
    }
  } catch (err) {
    // Ultimate fallback catch to guarantee the UI never throws unhandled errors
    return new DatabaseError('An unexpected database error occurred.', { cause: err });
  }
}