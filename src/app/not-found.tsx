import Link from 'next/link';
import { nav } from '@/lib/site';
import { Container } from '@/components/ui/Container';
import { ButtonLink } from '@/components/ui/Button';
import { Eyebrow } from '@/components/ui/SectionHeader';
import { AmbientGlow } from '@/components/ui/AmbientGlow';

export const metadata = {
  title: 'Page not found',
  robots: { index: false, follow: true },
};

export default function NotFound() {
  return (
    <section className="relative flex min-h-svh items-center overflow-hidden py-32">
      <div aria-hidden className="absolute inset-0 -z-10">
        <div className="bg-grid absolute inset-0 opacity-40 [mask-image:radial-gradient(ellipse_55%_55%_at_50%_45%,black,transparent)]" />
        <AmbientGlow
          className="left-1/2 top-1/2 size-[36rem] -translate-x-1/2 -translate-y-1/2"
          intensity={0.14}
          animated
        />
      </div>

      <Container className="relative text-center">
        <Eyebrow>Error 404</Eyebrow>

        <p className="mt-8 font-display text-[clamp(5rem,18vw,13rem)] font-semibold leading-none tracking-[-0.06em] text-white/[0.07]">
          404
        </p>

        <h1 className="mx-auto -mt-4 max-w-2xl text-balance-tight font-display text-[clamp(2rem,5vw,3.5rem)] font-semibold leading-[1] text-sheen sm:-mt-8">
          This page moved, or never existed.
        </h1>

        <p className="mx-auto mt-6 max-w-lg text-lg leading-relaxed text-muted">
          Either way, nothing here is broken on your end. Try one of these instead.
        </p>

        <div className="mt-10 flex flex-wrap items-center justify-center gap-3.5">
          <ButtonLink href="/" size="lg" withArrow>
            Back to home
          </ButtonLink>
          <ButtonLink href="/contact" size="lg" variant="secondary">
            Contact us
          </ButtonLink>
        </div>

        <nav aria-label="Site sections" className="mt-16">
          <ul className="flex flex-wrap items-center justify-center gap-x-7 gap-y-3">
            {nav.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="text-[0.9375rem] text-muted transition-colors duration-300 hover:text-accent"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </Container>
    </section>
  );
}
