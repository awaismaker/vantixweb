import type { Metadata } from 'next';
import { Clock3, FileCheck2, ShieldCheck } from 'lucide-react';
import { StartProjectForm } from '@/components/orders/StartProjectForm';
import { Container } from '@/components/ui/Container';
import { site } from '@/lib/site';

export const metadata: Metadata = {
  title: 'Start a project',
  description:
    'Tell Vantix Web what you are building. Share your service, scope, budget and timeline, and get a focused response within one business day.',
  alternates: { canonical: '/start-project' },
  robots: { index: true, follow: true },
};

const assurances = [
  { icon: Clock3, label: 'Reply in 1 business day' },
  { icon: FileCheck2, label: 'Fixed scope before work starts' },
  { icon: ShieldCheck, label: 'No commitment, no spam' },
];

export default function StartProjectPage() {
  return (
    <div className="relative overflow-hidden pb-24 pt-28 sm:pt-36">
      {/* Ambient background: one warm light source, a quiet grid, and a fade
          back into the page so the form stays the only bright object. */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute inset-x-0 top-0 h-[38rem] bg-[radial-gradient(ellipse_60%_50%_at_50%_0%,rgba(254,119,67,0.15),transparent_72%)]" />
        <div className="bg-grid absolute inset-x-0 top-0 h-[44rem] opacity-40 [mask-image:linear-gradient(to_bottom,black,transparent_82%)]" />
        <div className="absolute left-1/2 top-[-8rem] size-[28rem] -translate-x-1/2 rounded-full bg-accent/10 blur-[110px]" />
      </div>

      <Container size="narrow" className="max-w-4xl">
        <header className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-accent/25 bg-accent/[0.07] px-3.5 py-1.5 text-[0.6875rem] font-medium uppercase tracking-[0.18em] text-accent">
            <span className="size-1.5 rounded-full bg-accent shadow-[0_0_8px_1px_rgba(254,119,67,0.8)]" />
            Project intake
          </span>
          <h1 className="mt-5 font-display text-[clamp(2.15rem,5vw,3.5rem)] font-semibold leading-[1.02] tracking-[-0.045em] text-sheen">
            Let&apos;s scope the thing
            <br />
            <em className="font-editorial font-normal italic tracking-[-0.02em] text-accent">worth building.</em>
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-[1rem] leading-relaxed text-muted sm:text-[1.0625rem]">
            A few focused questions instead of a fifteen-field contact form. Tell us what you need and we&apos;ll come
            back with a clear plan, timeline and fixed price.
          </p>

          <ul className="mt-7 flex flex-wrap items-center justify-center gap-x-6 gap-y-2.5">
            {assurances.map(({ icon: Icon, label }) => (
              <li key={label} className="inline-flex items-center gap-2 text-[0.75rem] text-muted-2">
                <Icon aria-hidden className="size-3.5 text-accent/80" />
                {label}
              </li>
            ))}
          </ul>
        </header>

        <div className="mt-10 sm:mt-12">
          <StartProjectForm />
        </div>

        <p className="mt-7 text-center text-[0.75rem] leading-relaxed text-muted-2">
          Prefer email or phone? Reach us at{' '}
          <a
            href={`mailto:${site.email}`}
            className="text-muted underline decoration-line-2 underline-offset-4 transition-colors hover:text-accent hover:decoration-accent"
          >
            {site.email}
          </a>{' '}
          or{' '}
          <a
            href={`tel:${site.phoneHref}`}
            className="text-muted underline decoration-line-2 underline-offset-4 transition-colors hover:text-accent hover:decoration-accent"
          >
            {site.phone}
          </a>
          .
        </p>
      </Container>
    </div>
  );
}
