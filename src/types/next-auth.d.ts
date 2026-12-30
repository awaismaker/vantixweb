import type { Role } from '@/generated/prisma/enums';
import type { DefaultSession } from 'next-auth';

/**
 * Module augmentation for Auth.js.
 *
 * Without this, `session.user.role` is a type error at every call site and the
 * only alternative is casting to `any` in the places where authorisation
 * decisions are made - which is precisely where the type system is most worth
 * having.
 */
declare module 'next-auth' {
  interface Session {
    user: {
      id: string;
      role: Role;
      isActive: boolean;
    } & DefaultSession['user'];
  }

  interface User {
    role: Role;
    isActive: boolean;
  }
}
