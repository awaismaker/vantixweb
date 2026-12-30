import NextAuth, { type NextAuthConfig } from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import bcrypt from 'bcryptjs';
import { authConfig } from '@/auth.config';
import { db } from '@/server/db/client';
import { logger } from '@/server/logger';

const log = logger.child('auth');

/**
 * The app-level database tables are mapped to snake_case in schema.prisma
 * (`@@map("users")`), while the compatibility `db` proxy still addresses
 * Prisma-style model names. Credentials lookup is the one place that must be
 * exact, so it reads the `users` table directly rather than relying on the
 * proxy's unquoted-safe suggestions.
 */
type UserRow = {
  id: string;
  email: string;
  name: string | null;
  role: 'OWNER' | 'ADMIN' | 'EDITOR';
  isActive: boolean;
  password: string | null;
};

/**
 * Credentials lookup supports one address per role.
 *
 * `vantixweb.agency@gmail.com` intentionally owns three rows — OWNER, ADMIN
 * and EDITOR — each with its own password, and the role you get is the role of
 * the row whose hash matches. So the query must return *every* row for the
 * address (never `LIMIT 1`) and the password comparison, not the email, is what
 * picks the account.
 */
async function findUserByEmailAndPassword(address: string, password: string): Promise<UserRow | null> {
  const candidates = (await db.$queryRaw`
    SELECT id, email, name, role, "isActive", password
    FROM users
    WHERE lower(email) = ${address}
    ORDER BY CASE role WHEN 'OWNER' THEN 0 WHEN 'ADMIN' THEN 1 ELSE 2 END, id;
  `) as UserRow[];

  let matched: UserRow | null = null;

  // Compare against every candidate instead of stopping at the first match:
  // keeps the response time independent of which role the password resolves to.
  for (const candidate of candidates) {
    const hash = candidate.password;
    const isValid = hash ? await bcrypt.compare(password, hash) : false;
    if (isValid && candidate.isActive && !matched) {
      matched = candidate;
    }
  }

  return matched;
}

export const authOptions = {
  ...authConfig,
  session: { strategy: 'jwt' },

  providers: [
    Credentials({
      id: 'credentials',
      name: 'Credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          return null;
        }

        const address = (credentials.email as string).toLowerCase();
        const password = credentials.password as string;

        try {
          const user = await findUserByEmailAndPassword(address, password);

          if (!user) {
            log.warn('sign-in refused: no matching active account for these credentials', { email: address });
            return null;
          }

          await db.$queryRaw`
            UPDATE users SET "lastLoginAt" = NOW(), "updatedAt" = NOW() WHERE id = ${user.id};
          `;

          log.info('signed in successfully', { userId: user.id });

          return {
            id: user.id,
            email: user.email,
            name: user.name,
            role: user.role,
            isActive: user.isActive,
          };
        } catch (error) {
          log.error('database error during authorization', {
            detail: error instanceof Error ? error.message : String(error),
          });
          return null;
        }
      },
    }),
  ],

  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = (user as { role?: string }).role;
        token.isActive = (user as { isActive?: boolean }).isActive;
      }
      return token;
    },

    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.role = (token.role as 'OWNER' | 'ADMIN' | 'EDITOR') ?? 'EDITOR';
        session.user.isActive = (token.isActive as boolean) ?? false;
      }
      return session;
    },

    redirect({ url, baseUrl }) {
      if (url.startsWith('/')) return `${baseUrl}${url}`;
      try {
        if (new URL(url).origin === baseUrl) return url;
      } catch {
        /* fall through */
      }
      return baseUrl;
    },
  },
} satisfies NextAuthConfig;

export const { handlers, auth, signIn, signOut } = NextAuth(authOptions);