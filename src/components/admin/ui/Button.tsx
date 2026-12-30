import Link from 'next/link';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * The admin button system.
 *
 * A sibling to src/components/ui/Button.tsx, not a replacement for it — the
 * marketing button is tuned for a handful of large, rare CTAs on a page
 * designed to be looked at once. An admin surface is the opposite: dozens of
 * small, frequent, keyboard-driven actions, looked at for hours. Same accent,
 * same easing curve, same visual family — smaller radius, denser sizing, no
 * specular sweep (that reads as delightful once and distracting on the
 * twentieth click).
 */

export type AdminButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type AdminButtonSize = 'xs' | 'sm' | 'md';

const base =
  'group/abtn relative inline-flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg ' +
  'font-medium tracking-[-0.005em] transition-[transform,box-shadow,background-color,border-color,color,opacity] ' +
  'duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] active:scale-[0.98] ' +
  'disabled:pointer-events-none disabled:opacity-50';

const variants: Record<AdminButtonVariant, string> = {
  primary:
    'bg-[linear-gradient(180deg,#ff9764_0%,#fe7743_46%,#ee6531_100%)] text-ink shadow-btn ' +
    'hover:shadow-btn-hover hover:-translate-y-px',
  secondary:
    'border border-line bg-white/[0.03] text-bone shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)] ' +
    'hover:border-line-2 hover:bg-white/[0.055]',
  ghost: 'text-muted hover:bg-white/[0.045] hover:text-bone',
  danger:
    'border border-red-400/25 bg-red-400/[0.06] text-red-300 hover:border-red-400/40 hover:bg-red-400/[0.11]',
};

const sizes: Record<AdminButtonSize, string> = {
  xs: 'h-7 px-2.5 text-[0.75rem]',
  sm: 'h-9 px-3.5 text-[0.8125rem]',
  md: 'h-10 px-4 text-[0.875rem]',
};

const iconSizes: Record<AdminButtonSize, string> = {
  xs: 'size-7',
  sm: 'size-9',
  md: 'size-10',
};

type CommonProps = {
  variant?: AdminButtonVariant;
  size?: AdminButtonSize;
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  className?: string;
  children?: React.ReactNode;
};

export type ButtonProps = CommonProps & React.ComponentPropsWithoutRef<'button'>;

export function Button({
  variant = 'secondary',
  size = 'sm',
  isLoading,
  leftIcon,
  rightIcon,
  className,
  children,
  disabled,
  ...props
}: ButtonProps) {
  return (
    <button
      className={cn(base, variants[variant], sizes[size], className)}
      disabled={disabled || isLoading}
      {...props}
    >
      {isLoading ? <Loader2 aria-hidden className="size-3.5 animate-spin" /> : leftIcon}
      {children}
      {!isLoading && rightIcon}
    </button>
  );
}

export type LinkButtonProps = CommonProps &
  { href: string } & Omit<React.ComponentPropsWithoutRef<typeof Link>, 'href' | 'className' | 'children'>;

export function LinkButton({
  href,
  variant = 'secondary',
  size = 'sm',
  isLoading,
  leftIcon,
  rightIcon,
  className,
  children,
  ...props
}: LinkButtonProps) {
  const isExternal = /^(https?:|mailto:|tel:)/.test(href);
  const classes = cn(base, variants[variant], sizes[size], className);
  const content = (
    <>
      {isLoading ? <Loader2 aria-hidden className="size-3.5 animate-spin" /> : leftIcon}
      {children}
      {!isLoading && rightIcon}
    </>
  );

  if (isExternal) {
    return (
      <a href={href} className={classes} rel="noopener noreferrer" target={href.startsWith('http') ? '_blank' : undefined}>
        {content}
      </a>
    );
  }

  return (
    <Link href={href} className={classes} {...props}>
      {content}
    </Link>
  );
}

export type IconButtonProps = {
  icon: React.ReactNode;
  label: string;
  variant?: AdminButtonVariant;
  size?: AdminButtonSize;
  isLoading?: boolean;
  className?: string;
} & Omit<React.ComponentPropsWithoutRef<'button'>, 'children'>;

/** A square, icon-only button. `label` is required and becomes the accessible name. */
export function IconButton({
  icon,
  label,
  variant = 'ghost',
  size = 'sm',
  isLoading,
  className,
  disabled,
  ...props
}: IconButtonProps) {
  return (
    <button
      aria-label={label}
      title={label}
      className={cn(base, variants[variant], iconSizes[size], 'px-0', className)}
      disabled={disabled || isLoading}
      {...props}
    >
      {isLoading ? <Loader2 aria-hidden className="size-3.5 animate-spin" /> : icon}
    </button>
  );
}

/**
 * A primary-ish action paired with 1-2 secondary options sharing one border —
 * used where several close variants of "do the same thing" (CSV vs. JSON
 * export) don't warrant a full dropdown menu.
 */
export function SplitButtonLink({
  options,
  size = 'sm',
  className,
}: {
  options: { label: string; href: string; icon?: React.ReactNode }[];
  size?: AdminButtonSize;
  className?: string;
}) {
  return (
    <div className={cn('flex items-center overflow-hidden rounded-lg border border-line', className)}>
      {options.map((opt, i) => (
        <a
          key={opt.href}
          href={opt.href}
          className={cn(
            'inline-flex items-center gap-1.5 text-bone transition-colors hover:bg-white/[0.045]',
            sizes[size],
            i > 0 && 'border-l border-line',
          )}
        >
          {opt.icon}
          {opt.label}
        </a>
      ))}
    </div>
  );
}
