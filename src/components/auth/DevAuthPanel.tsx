import { CheckCircle2, TerminalSquare } from 'lucide-react';
import { CopyButton } from '@/components/admin/leads/CopyButton';
import type { LoginDevInfo } from '@/app/(auth)/login/actions';

/**
 * Development-only readout of a magic-link request.
 *
 * This can only ever receive data in development: `state.dev` is populated by
 * requestMagicLink() via withDevAuthCapture(), which is `null` outside
 * `isDevelopment()` with no code path to override that. There is deliberately
 * no separate client-side "am I in dev" check here — gating on the presence
 * of `dev` data *is* the guard, and it can't be spoofed from the browser
 * because the server never sends it outside development in the first place.
 */
export function DevAuthPanel({ dev, email }: { dev: LoginDevInfo; email: string }) {
  const linkWasLogged = dev.loginUrl && !dev.delivered;

  return (
    <div className="mt-6 rounded-2xl border border-dashed border-amber-400/30 bg-amber-400/[0.06] p-5 text-left">
      <div className="flex items-center gap-2 text-[0.8125rem] font-medium text-amber-300">
        <TerminalSquare aria-hidden className="size-4" />
        Development mode
      </div>

      {!dev.emailConfigured && (
        <p className="mt-2 text-[0.8125rem] leading-relaxed text-amber-200/80">
          Email delivery is disabled — no <code className="text-amber-200">RESEND_API_KEY</code> is set,
          so nothing was sent to an inbox.
        </p>
      )}

      {dev.steps.length > 0 && (
        <ul className="mt-3 space-y-1 text-[0.8125rem] text-muted">
          {dev.steps.map((step) => (
            <li key={step} className="flex items-center gap-2">
              <CheckCircle2 aria-hidden className="size-3.5 shrink-0 text-amber-300/70" />
              {step}
            </li>
          ))}
        </ul>
      )}

      {linkWasLogged && dev.loginUrl && (
        <div className="mt-4 space-y-3 border-t border-amber-400/20 pt-4">
          <p className="text-[0.8125rem] text-amber-200/80">A magic link has been generated:</p>
          <div className="flex flex-wrap items-center gap-3">
            <a
              href={dev.loginUrl}
              className="inline-flex h-9 items-center rounded-full bg-amber-400/15 px-4 text-[0.8125rem] font-medium text-amber-200 transition-colors hover:bg-amber-400/25"
            >
              Open login link
            </a>
            <CopyButton value={dev.loginUrl} label="login link" className="text-amber-200/80 hover:text-amber-100" />
          </div>
        </div>
      )}

      {dev.emailConfigured && dev.delivered && (
        <p className="mt-3 text-[0.8125rem] text-amber-200/80">
          A real provider is configured — the link was sent to <span className="text-amber-200">{email}</span>,
          not logged.
        </p>
      )}
    </div>
  );
}
