import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * Styled native `<select>`.
 *
 * A native control rather than a headless listbox: every select in the admin
 * area is a handful of options, works with the keyboard for free, and needs
 * no positioning logic — the one thing a native select cannot do (custom
 * option rendering) is never actually needed here. This just gives every
 * instance the same height, padding and chevron instead of four components
 * each re-deriving `h-9 rounded-lg border border-line …` slightly differently.
 */
export function Select({
  className,
  wrapperClassName,
  uiSize = 'sm',
  ...props
}: Omit<React.ComponentPropsWithoutRef<'select'>, 'size'> & {
  wrapperClassName?: string;
  /** Visual size. Named `uiSize` to avoid colliding with the native `size` (rows-visible) attribute. */
  uiSize?: 'xs' | 'sm' | 'md';
}) {
  const heights = { xs: 'h-7 text-[0.75rem]', sm: 'h-9 text-[0.8125rem]', md: 'h-10 text-[0.875rem]' } as const;

  return (
    <div className={cn('relative', wrapperClassName)}>
      <select
        className={cn(
          'w-full appearance-none rounded-lg border border-line bg-white/[0.025] pl-3 pr-8 text-bone',
          'transition-colors duration-200 hover:border-line-2 focus:border-accent/60 focus:bg-white/[0.045] focus:outline-none',
          'disabled:opacity-60',
          heights[uiSize],
          className,
        )}
        {...props}
      />
      <ChevronDown
        aria-hidden
        className="pointer-events-none absolute right-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-2"
      />
    </div>
  );
}
