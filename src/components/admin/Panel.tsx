import { cn } from '@/lib/utils';

/**
 * Admin surface primitive.
 *
 * Intentionally quieter than the marketing GlassCard: no cursor spotlight, no
 * hover lift, no accent glow. Those make a portfolio card feel alive; in a data
 * tool they are motion the user did not ask for, on surfaces they will look at
 * for hours.
 */
export function Panel({
  className,
  children,
  ...props
}: React.ComponentPropsWithoutRef<'section'>) {
  return (
    <section
      className={cn(
        'rounded-2xl border border-line bg-[linear-gradient(160deg,rgba(255,255,255,0.04),rgba(255,255,255,0.012))]',
        'shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06),0_18px_40px_-28px_rgba(0,0,0,0.8)]',
        className,
      )}
      {...props}
    >
      {children}
    </section>
  );
}

export function PanelHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-line px-6 py-5">
      <div>
        <h2 className="font-display text-[1rem] font-semibold tracking-[-0.02em] text-bone">{title}</h2>
        {description && <p className="mt-1 text-[0.8125rem] leading-relaxed text-muted">{description}</p>}
      </div>
      {action}
    </div>
  );
}

/** Placeholder for a feature whose shell exists but whose build is a later sprint. */
export function ComingSoon({ label, note }: { label: string; note: string }) {
  return (
    <div className="px-6 py-10 text-center">
      <span className="inline-block rounded-full border border-line bg-white/[0.03] px-3 py-1 text-[0.625rem] font-medium uppercase tracking-[0.16em] text-muted-2">
        {label}
      </span>
      <p className="mx-auto mt-4 max-w-sm text-[0.875rem] leading-relaxed text-muted">{note}</p>
    </div>
  );
}
