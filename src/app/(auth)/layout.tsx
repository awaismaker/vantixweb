import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { site } from '@/lib/site';
import { LogoMark } from '@/components/ui/Logo';
import { AmbientGlow } from '@/components/ui/AmbientGlow';

/**
 * Authentication shell.
 *
 * A route group, so /login keeps its URL. Intentionally free of the marketing
 * navbar and footer: at this point the visitor has one job, and the only other
 * link offered is the way back to the public site.
 *
 * Reuses the site's tokens and lighting so signing in feels like part of the
 * same product rather than a bolted-on admin tool.
 */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative flex min-h-svh flex-col overflow-hidden bg-ink">
      {/* Same three-source lighting as the marketing hero, dialled down. */}
      <div aria-hidden className="absolute inset-0 -z-10">
        <div className="bg-grid absolute inset-0 opacity-40 [mask-image:radial-gradient(ellipse_60%_50%_at_50%_35%,black,transparent)]" />
        <AmbientGlow className="left-1/2 top-[-18rem] size-[44rem] -translate-x-1/2" intensity={0.13} animated />
        <AmbientGlow className="bottom-[-16rem] right-[-10rem] size-[34rem]" intensity={0.08} color="cool" animated />
      </div>

      <header className="relative px-6 py-6 sm:px-8">
        <nav className="mx-auto flex max-w-6xl items-center justify-between">
          <Link href="/" className="inline-flex items-center gap-2.5" aria-label={`${site.name} — home`}>
            <LogoMark className="size-7" />
            <span className="font-display text-[1.0625rem] font-semibold tracking-[-0.03em] text-bone">
              {site.wordmark}
            </span>
          </Link>
          <Link
            href="/"
            className="group inline-flex items-center gap-2 text-[0.875rem] text-muted transition-colors duration-300 hover:text-bone"
          >
            <ArrowLeft
              aria-hidden
              className="size-3.5 transition-transform duration-500 group-hover:-translate-x-0.5"
            />
            Back to site
          </Link>
        </nav>
      </header>

      <main className="relative flex flex-1 items-center justify-center px-6 pb-20 pt-4 sm:px-8">
        {children}
      </main>

      <footer className="relative px-6 pb-8 text-center sm:px-8">
        <p className="text-[0.75rem] text-muted-2">
          © {new Date().getFullYear()} {site.legalName}
        </p>
      </footer>
    </div>
  );
}
