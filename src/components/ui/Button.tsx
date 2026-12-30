import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { cn } from '@/lib/utils';

type Variant = 'primary' | 'secondary' | 'ghost';
type Size = 'sm' | 'md' | 'lg';

type BaseProps = {
  variant?: Variant;
  size?: Size;
  withArrow?: boolean;
  className?: string;
  children: React.ReactNode;
};

const base =
  'group/btn relative isolate inline-flex items-center justify-center gap-2 overflow-hidden rounded-full ' +
  'font-medium tracking-[-0.01em] transition-[transform,box-shadow,background-color,border-color,color] ' +
  'duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform ' +
  'active:scale-[0.985] disabled:pointer-events-none disabled:opacity-50';

/**
 * Primary is a lit object, not a flat fill: a vertical gradient (light at the
 * top, saturated at the bottom) plus a bright 1px inner top edge, so it reads
 * as a physical pill catching light rather than a coloured rectangle.
 */
const variants: Record<Variant, string> = {
  primary:
    'bg-[linear-gradient(180deg,#FF9764_0%,#FE7743_46%,#EE6531_100%)] text-ink ' +
    'shadow-btn hover:shadow-btn-hover hover:-translate-y-px',
  secondary:
    'border border-line-2 bg-white/[0.045] text-bone backdrop-blur-xl ' +
    'shadow-[inset_0_1px_0_0_rgba(255,255,255,0.1),0_12px_32px_-16px_rgba(0,0,0,0.7)] ' +
    'hover:-translate-y-px hover:border-accent/35 hover:bg-white/[0.075] ' +
    'hover:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.14),0_18px_40px_-16px_rgba(0,0,0,0.8)]',
  ghost:
    'text-muted underline decoration-line-2 decoration-1 underline-offset-[6px] ' +
    'hover:text-bone hover:decoration-accent',
};

const sizes: Record<Size, string> = {
  sm: 'h-9 px-4 text-[0.8125rem]',
  md: 'h-11 px-5 text-[0.9375rem]',
  lg: 'h-[3.25rem] px-8 text-[0.9375rem]',
};

function Inner({
  children,
  withArrow,
  variant,
}: {
  children: React.ReactNode;
  withArrow?: boolean;
  variant: Variant;
}) {
  return (
    <>
      {/* Specular sweep. Kept low-opacity — at 28% it looked like a cheap
          shine effect; at 16% it reads as light moving across a surface. */}
      {variant !== 'ghost' && (
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-10 -translate-x-full bg-[linear-gradient(100deg,transparent,rgba(255,255,255,0.16),transparent)] transition-transform duration-[1100ms] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/btn:translate-x-full"
        />
      )}
      <span className="relative whitespace-nowrap">{children}</span>
      {withArrow && (
        <ArrowUpRight
          aria-hidden
          className="relative -mr-0.5 size-[0.9375rem] shrink-0 opacity-80 transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/btn:translate-x-0.5 group-hover/btn:-translate-y-0.5 group-hover/btn:opacity-100"
        />
      )}
    </>
  );
}

type ButtonLinkProps = BaseProps & { href: string } & Omit<
    React.ComponentPropsWithoutRef<typeof Link>,
    'href' | 'className' | 'children'
  >;

export function ButtonLink({
  href,
  variant = 'primary',
  size = 'md',
  withArrow,
  className,
  children,
  ...props
}: ButtonLinkProps) {
  const isExternal = href.startsWith('http') || href.startsWith('mailto:') || href.startsWith('tel:');
  const classes = cn(base, variants[variant], sizes[size], className);

  if (isExternal) {
    return (
      <a
        href={href}
        className={classes}
        rel="noopener noreferrer"
        target={href.startsWith('http') ? '_blank' : undefined}
      >
        <Inner withArrow={withArrow} variant={variant}>
          {children}
        </Inner>
      </a>
    );
  }

  return (
    <Link href={href} className={classes} {...props}>
      <Inner withArrow={withArrow} variant={variant}>
        {children}
      </Inner>
    </Link>
  );
}

type ButtonProps = BaseProps & React.ComponentPropsWithoutRef<'button'>;

export function Button({
  variant = 'primary',
  size = 'md',
  withArrow,
  className,
  children,
  ...props
}: ButtonProps) {
  return (
    <button className={cn(base, variants[variant], sizes[size], className)} {...props}>
      <Inner withArrow={withArrow} variant={variant}>
        {children}
      </Inner>
    </button>
  );
}

/**
 * Circular icon affordance used on cards. Fills with accent on the parent's
 * hover, which gives every card one unmistakable "this is clickable" signal.
 */
export function ArrowBadge({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        'grid size-11 shrink-0 place-items-center rounded-full border border-line-2 bg-white/[0.035] text-bone',
        'transition-[background-color,border-color,color,transform] duration-[600ms] ease-[cubic-bezier(0.16,1,0.3,1)]',
        'group-hover/card:border-accent group-hover/card:bg-accent group-hover/card:text-ink',
        className,
      )}
    >
      <ArrowUpRight className="size-[1.05rem] transition-transform duration-[600ms] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/card:translate-x-0.5 group-hover/card:-translate-y-0.5" />
    </span>
  );
}
