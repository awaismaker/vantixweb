import { Container } from '@/components/ui/Container';
import { Eyebrow } from '@/components/ui/SectionHeader';
import { Reveal } from '@/components/ui/Reveal';
import { AmbientGlow } from '@/components/ui/AmbientGlow';
import { cn } from '@/lib/utils';

/**
 * Shared hero for every interior page. Calm by design — the cinematic
 * treatments belong to the homepage.
 */
export function PageHero({
  eyebrow,
  title,
  description,
  children,
  align = 'left',
  className,
}: {
  eyebrow: string;
  title: React.ReactNode;
  description?: React.ReactNode;
  children?: React.ReactNode;
  align?: 'left' | 'center';
  className?: string;
}) {
  return (
    <section className={cn('relative overflow-hidden pb-16 pt-36 lg:pb-24 lg:pt-48', className)}>
      <div aria-hidden className="absolute inset-0 -z-10">
        <div className="bg-grid absolute inset-0 opacity-40 [mask-image:radial-gradient(ellipse_60%_70%_at_50%_0%,black,transparent)]" />
        <AmbientGlow className="left-1/2 top-[-16rem] size-[42rem] -translate-x-1/2" intensity={0.11} animated />
      </div>

      <Container>
        <div className={cn('max-w-4xl', align === 'center' && 'mx-auto text-center')}>
          <Reveal>
            <Eyebrow>{eyebrow}</Eyebrow>
          </Reveal>
          <Reveal delay={0.06}>
            <h1 className="mt-6 text-balance-tight font-display text-[clamp(2.5rem,6.4vw,4.75rem)] font-semibold leading-[0.95] text-sheen">
              {title}
            </h1>
          </Reveal>
          {description && (
            <Reveal delay={0.12}>
              <p className="mt-7 max-w-2xl text-lg leading-relaxed text-muted sm:text-xl">
                {description}
              </p>
            </Reveal>
          )}
          {children && (
            <Reveal delay={0.18}>
              <div className="mt-10">{children}</div>
            </Reveal>
          )}
        </div>
      </Container>
    </section>
  );
}
