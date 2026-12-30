'use server';

import { AuthError } from 'next-auth';
import { z } from 'zod';
import { signIn } from '@/auth';
import { logger } from '@/server/logger';

const log = logger.child('login');

const schema = z.object({
  email: z.string().email('Enter a valid email address.').max(320).trim().toLowerCase(),
  password: z.string().min(1, 'Password is required.'),
  callbackUrl: z.string().startsWith('/').optional(),
});

export type LoginState =
  | { status: 'idle' }
  | { status: 'success' }
  | { status: 'error'; message: string; fieldError?: string };

/**
 * Development-only diagnostics about a magic-link request. Only ever populated
 * outside production by `withDevAuthCapture`, which is why the panel that reads
 * it is safe to render unconditionally.
 */
export type LoginDevInfo = {
  emailConfigured: boolean;
  delivered: boolean;
  loginUrl?: string | null;
  steps: string[];
};

/**
 * Authenticate user with credentials.
 */
export async function loginWithCredentials(
  _previous: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const parsed = schema.safeParse({
    email: formData.get('email'),
    password: formData.get('password'),
    callbackUrl: formData.get('callbackUrl') || undefined,
  });

  if (!parsed.success) {
    const issues = parsed.error.flatten().fieldErrors;
    const message = issues.email?.[0] || issues.password?.[0] || 'Invalid credentials provided.';
    return { status: 'error', message, fieldError: message };
  }

  const { email, password, callbackUrl } = parsed.data;

  try {
    await signIn('credentials', {
      email,
      password,
      redirectTo: callbackUrl ?? '/admin',
    });

    return { status: 'success' };
  } catch (error) {
    if (error instanceof AuthError) {
      log.warn('auth error during credentials login', { type: error.type });

      switch (error.type) {
        case 'CredentialsSignin':
          return {
            status: 'error',
            message: 'Invalid email or password.',
          };
        case 'AccessDenied':
          return {
            status: 'error',
            message: 'Your account is disabled or inactive.',
          };
        default:
          return {
            status: 'error',
            message: 'Sign-in is temporarily unavailable. Please try again shortly.',
          };
      }
    }

    // Re-throw Next.js redirect exceptions so navigation works as expected
    throw error;
  }
}