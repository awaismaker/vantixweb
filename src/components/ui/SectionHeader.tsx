import { cn } from '@/lib/utils';
import { Reveal } from './Reveal';

type SectionHeaderProps = {
  eyebrow?: string;
  /** Editorial section index, e.g. "03". Builds a sense of a designed document. */
  index?: string;
  title: React.ReactNode;
  description?: React.ReactNode;
  align?: 'left' | 'center';
  className?: string;
  as?: 'h1' | 'h2';
  /** Right-aligned slot for a secondary CTA, so headers stay balanced. */
  actions?: React.ReactNode;
};

/**
 * Small caps label: accent dot, tracked-out text, then a hairline that runs
 * away from it. The trailing rule is what makes it read as typography rather
 * than a stray line of small text.
 */
export function Eyebrow({
  children,
  className,
  rule = true,
}: {
  children: React.ReactNode;
  className?: string;
  rule?: boolean;
}) {
  return (
    <span className={cn('flex items-center gap-3', className)}>
      <span
        aria-hidden
        className="size-[5px] shrink-0 rounded-full bg-accent shadow-[0_0_0_3px_rgba(254,119,67,0.16),0_0_14px_2px_rgba(254,119,67,0.65)]"
      />
      <span className="text-[0.6875rem] font-medium uppercase tracking-[0.24em] text-muted">
        {children}
      </span>
      {rule && (
        <span
          aria-hidden
          className="h-px w-14 bg-[linear-gradient(to_right,rgba(255,255,255,0.18),transparent)]"
        />
      )}
    </span>
  );
}

export function SectionHeader({
  eyebrow,
  index,
  title,
  description,
  align = 'left',
  className,
  as: Heading = 'h2',
  actions,
}: SectionHeaderProps) {
  const header = (
    <div className={cn('max-w-3xl', align === 'center' && 'mx-auto text-center')}>
      {eyebrow && (
        <Reveal>
          <span className={cn('flex items-center gap-4', align === 'center' && 'justify-center')}>
            {index && (
              <span className="font-mono text-[0.6875rem] tracking-[0.18em] text-accent/70 tnum">
                {index}
              </span>
            )}
            <Eyebrow rule={align !== 'center'}>{eyebrow}</Eyebrow>
          </span>
        </Reveal>
      )}
      <Reveal delay={0.06}>
        <Heading
          className={cn(
            'mt-6 text-balance-tight font-display text-[clamp(2.125rem,4.6vw,3.75rem)] font-semibold leading-[0.98] text-sheen',
          )}
        >
          {title}
        </Heading>
      </Reveal>
      {description && (
        <Reveal delay={0.12}>
          <p
            className={cn(
              'mt-6 text-[1.0625rem] leading-[1.65] text-muted sm:text-[1.1875rem]',
              align === 'center' ? 'mx-auto max-w-2xl' : 'max-w-xl',
            )}
          >
            {description}
          </p>
        </Reveal>
      )}
    </div>
  );

  if (!actions) return <div className={className}>{header}</div>;

  return (
    <div className={cn('flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between', className)}>
      {header}
      <Reveal delay={0.18} className="shrink-0 lg:pb-2">
        {actions}
      </Reveal>
    </div>
  );
}
