import { clients } from '@/data/clients';
import { Container } from '@/components/ui/Container';
import { Marquee } from '@/components/ui/Marquee';
import { Reveal } from '@/components/ui/Reveal';

/**
 * SECTION 2 — Trusted By. Deliberately the quietest section on the page: one
 * line of context, one strip, no scroll effects.
 *
 * Treated as an inset band — slightly darker than the page, with a top edge
 * highlight and inner shadow — so it reads as a considered pause between the
 * hero and the portfolio rather than an empty gap with grey text in it.
 */
export function TrustedBy() {
  return (
    <section
      aria-label="Clients"
      className="edge-light relative border-y border-line bg-[linear-gradient(to_bottom,rgba(0,0,0,0.28),rgba(255,255,255,0.012))] py-16 lg:py-20"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 shadow-[inset_0_18px_36px_-24px_rgba(0,0,0,0.9),inset_0_-18px_36px_-24px_rgba(0,0,0,0.9)]"
      />

      <Container className="relative">
        <Reveal>
          <p className="flex items-center justify-center gap-4 text-center text-[0.6875rem] font-medium uppercase tracking-[0.24em] text-muted-2">
            <span aria-hidden className="hidden h-px w-12 bg-[linear-gradient(to_right,transparent,rgba(255,255,255,0.16))] sm:block" />
            Trusted by businesses that take their website seriously
            <span aria-hidden className="hidden h-px w-12 bg-[linear-gradient(to_left,transparent,rgba(255,255,255,0.16))] sm:block" />
          </p>
        </Reveal>
      </Container>

      <Reveal delay={0.08} className="relative mt-11">
        <Marquee speed={52}>
          {clients.map((client) => (
            <div
              key={client.name}
              className="flex shrink-0 items-baseline gap-2.5 border-l border-line px-10 opacity-60 transition-opacity duration-500 hover:opacity-100 sm:px-14"
            >
              <span className="whitespace-nowrap font-display text-[1.375rem] font-semibold tracking-[-0.025em] text-bone/90 sm:text-2xl">
                {client.name}
              </span>
              {client.note && (
                <span className="whitespace-nowrap text-[0.625rem] uppercase tracking-[0.2em] text-muted-2">
                  {client.note}
                </span>
              )}
            </div>
          ))}
        </Marquee>
      </Reveal>
    </section>
  );
}
