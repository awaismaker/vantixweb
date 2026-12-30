import { cn } from '@/lib/utils';

/**
 * Minimal browser chrome used to frame portfolio mockups. Deliberately quiet:
 * three dots, a URL pill, no skeuomorphism.
 */
export function BrowserFrame({
  url,
  children,
  className,
}: {
  url: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'overflow-hidden rounded-[1.1rem] border border-line bg-ink-2 shadow-[0_30px_80px_-40px_rgba(0,0,0,0.9)]',
        className,
      )}
    >
      <div className="flex items-center gap-3 border-b border-line bg-white/[0.025] px-4 py-2.5">
        <div aria-hidden className="flex gap-1.5">
          <span className="size-2 rounded-full bg-white/15" />
          <span className="size-2 rounded-full bg-white/15" />
          <span className="size-2 rounded-full bg-white/15" />
        </div>
        <div className="mx-auto flex max-w-[60%] items-center gap-1.5 truncate rounded-md bg-white/[0.04] px-3 py-1 text-[0.6875rem] text-muted-2">
          <span className="size-1.5 shrink-0 rounded-full bg-emerald-400/60" />
          <span className="truncate">{url}</span>
        </div>
      </div>
      <div className="aspect-16/10">{children}</div>
    </div>
  );
}
