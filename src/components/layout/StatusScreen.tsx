import Link from 'next/link';
import { Container } from '@/components/ui/Container';
import { ButtonLink } from '@/components/ui/Button';
import { Eyebrow } from '@/components/ui/SectionHeader';
import { AmbientGlow } from '@/components/ui/AmbientGlow';

/**
 * Shared shell for status pages (401, 403, and anything similar later).
 *
 * Extracted so the three error states cannot drift apart visually, and because
 * an error page that looks unlike the rest of the product is itself a small
 * signal that something is broken.
 */
export function StatusScreen({
  code,
  eyebrow,
  title,
  description,
  actions,
  detail,
}: {
  code: string;
  eyebrow: string;
  title: string;
  description: string;
  actions: React.ReactNode;
  detail?: string;
}) {
  return (
    <section className="relative flex min-h-svh items-center overflow-hidden bg-ink py-24">
      <div aria-hidden className="absolute inset-0 -z-10">
        <div className="bg-grid absolute inset-0 opacity-40 [mask-image:radial-gradient(ellipse_55%_55%_at_50%_45%,black,transparent)]" />
        <AmbientGlow
          className="left-1/2 top-1/2 size-[34rem] -translate-x-1/2 -translate-y-1/2"
          intensity={0.12}
          animated
        />
      </div>

      <Container className="relative text-center">
        <span className="inline-flex justify-center">
          <Eyebrow>{eyebrow}</Eyebrow>
        </span>

        <p
          aria-hidden
          className="mt-8 font-display text-[clamp(5rem,18vw,13rem)] font-semibold leading-none tracking-[-0.06em] text-white/[0.07] tnum"
        >
          {code}
        </p>

        <h1 className="mx-auto -mt-4 max-w-2xl text-balance-tight font-display text-[clamp(1.875rem,5vw,3.25rem)] font-semibold leading-[1] text-sheen sm:-mt-8">
          {title}
        </h1>

        <p className="mx-auto mt-6 max-w-lg text-[1.0625rem] leading-relaxed text-muted">{description}</p>

        {detail && (
          <p className="mx-auto mt-4 inline-block rounded-full border border-line bg-white/[0.03] px-4 py-1.5 font-mono text-[0.75rem] text-muted-2">
            {detail}
          </p>
        )}

        <div className="mt-10 flex flex-wrap items-center justify-center gap-3.5">{actions}</div>
      </Container>
    </section>
  );
}

export { ButtonLink, Link };
