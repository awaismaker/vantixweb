import { cn } from '@/lib/utils';

export type MockupVariant =
  | 'studio'
  | 'dental'
  | 'interiors'
  | 'commerce'
  | 'roofing'
  | 'finance'
  | 'saas';

/* ==========================================================================
   Why this exists
   --------------------------------------------------------------------------
   Portfolio thumbnails are normally heavy screenshots. These are rendered in
   CSS instead: they scale to any size without blurring, cost no network
   requests, keep Lighthouse green, and — critically for the hero — their inner
   layers can be pulled apart individually by GSAP.

   Every element is sized in `cqw` (container query width), so one mockup looks
   correct inside a 320px card and inside a full-screen laptop zoom.
   ========================================================================== */

const tones = {
  warm: 'bg-[radial-gradient(120%_120%_at_20%_10%,#ffb489_0%,#e0743f_38%,#8c3d1c_100%)]',
  clay: 'bg-[radial-gradient(120%_120%_at_75%_15%,#d9b8a3_0%,#a97b60_45%,#4e3226_100%)]',
  sage: 'bg-[radial-gradient(120%_120%_at_30%_20%,#c3d1c0_0%,#7d9481_45%,#39473c_100%)]',
  slate: 'bg-[radial-gradient(120%_120%_at_70%_10%,#b6c2d6_0%,#6d7c95_45%,#2b3547_100%)]',
  noir: 'bg-[radial-gradient(120%_120%_at_25%_15%,#4b5364_0%,#252c39_50%,#0d1016_100%)]',
  cream: 'bg-[radial-gradient(120%_120%_at_25%_15%,#f6efe6_0%,#e2d5c4_50%,#bda88f_100%)]',
} as const;

type Tone = keyof typeof tones;

/** Stand-in for photography: an abstract duotone plate with a soft light source. */
function Plate({ tone = 'slate', className }: { tone?: Tone; className?: string }) {
  return (
    <div className={cn('relative overflow-hidden', tones[tone], className)}>
      <div className="absolute inset-0 bg-[linear-gradient(115deg,rgba(255,255,255,0.22),transparent_45%)]" />
      <div className="absolute -bottom-1/3 left-1/2 h-2/3 w-[130%] -translate-x-1/2 rounded-[50%] bg-black/25 blur-[2cqw]" />
    </div>
  );
}

/** Skeleton text line. Width is a percentage of its container. */
function Bar({
  w = '100%',
  h = '0.85cqw',
  dark,
  className,
}: {
  w?: string;
  h?: string;
  dark?: boolean;
  className?: string;
}) {
  return (
    <span
      className={cn('block rounded-full', dark ? 'bg-black/12' : 'bg-white/14', className)}
      style={{ width: w, height: h }}
    />
  );
}

function Nav({
  brand,
  links,
  cta,
  light,
  serif,
}: {
  brand: string;
  links: string[];
  cta: string;
  light?: boolean;
  serif?: boolean;
}) {
  return (
    <div data-layer="nav" className="flex items-center justify-between">
      <span
        className={cn(
          'text-[1.5cqw] font-semibold tracking-[0.2em]',
          serif && 'font-editorial tracking-[0.12em]',
          light ? 'text-black/85' : 'text-white/95',
        )}
      >
        {brand}
      </span>
      <div className="flex items-center gap-[2.2cqw]">
        {links.map((l) => (
          <span
            key={l}
            className={cn('text-[1.05cqw] tracking-[0.02em]', light ? 'text-black/55' : 'text-white/60')}
          >
            {l}
          </span>
        ))}
        <span
          className={cn(
            'rounded-full px-[1.6cqw] py-[0.7cqw] text-[1.05cqw] font-medium',
            light ? 'bg-black text-white' : 'bg-accent text-[#0b0f19]',
          )}
        >
          {cta}
        </span>
      </div>
    </div>
  );
}

/* ==========================================================================
   Variants
   ========================================================================== */

function Studio() {
  return (
    <div className="relative flex h-full w-full flex-col justify-between bg-[#090c13] px-[4cqw] py-[3cqw]">
      <div
        aria-hidden
        className="absolute -left-[10cqw] -top-[18cqw] size-[46cqw] rounded-full bg-accent opacity-[0.16] blur-[8cqw]"
      />
      <div
        aria-hidden
        className="absolute -right-[14cqw] top-[24cqw] size-[38cqw] rounded-full bg-[#3d6bff] opacity-[0.10] blur-[8cqw]"
      />

      <Nav brand="MERIDIAN" links={['Projects', 'Studio', 'Journal']} cta="Enquire" serif />

      <div data-layer="type" className="relative mt-[2cqw] max-w-[62%]">
        <span className="text-[0.95cqw] uppercase tracking-[0.34em] text-accent">
          Architecture &amp; Interiors
        </span>
        <h3 className="mt-[1.6cqw] text-[6.4cqw] font-semibold leading-[0.92] tracking-[-0.045em] text-white">
          Spaces that
          <br />
          hold <em className="font-editorial font-normal italic text-accent">light</em>.
        </h3>
        <p className="mt-[1.8cqw] max-w-[78%] text-[1.15cqw] leading-[1.6] text-white/45">
          A studio practice working between coastal California and northern Italy on residences,
          galleries and small civic buildings.
        </p>
      </div>

      <div data-layer="grid" className="relative mt-[2.4cqw] grid grid-cols-3 gap-[1.4cqw]">
        {[
          { tone: 'clay' as Tone, name: 'Cliff House', place: 'Big Sur' },
          { tone: 'sage' as Tone, name: 'Vine Pavilion', place: 'Piedmont' },
          { tone: 'noir' as Tone, name: 'Ash Gallery', place: 'Oakland' },
        ].map((p) => (
          <div key={p.name} className="overflow-hidden rounded-[1.1cqw] border border-white/[0.07] bg-white/[0.02]">
            <Plate tone={p.tone} className="h-[11cqw] w-full" />
            <div className="flex items-center justify-between px-[1.1cqw] py-[0.95cqw]">
              <span className="text-[1cqw] font-medium text-white/85">{p.name}</span>
              <span className="text-[0.85cqw] text-white/35">{p.place}</span>
            </div>
          </div>
        ))}
      </div>

      <div
        data-layer="stat"
        className="relative mt-[2cqw] flex items-center justify-between border-t border-white/[0.07] pt-[1.5cqw]"
      >
        {[
          ['24', 'Completed projects'],
          ['7', 'Design awards'],
          ['2011', 'Founded'],
        ].map(([v, l]) => (
          <div key={l} className="flex items-baseline gap-[0.7cqw]">
            <span className="text-[1.7cqw] font-semibold tracking-[-0.03em] text-white">{v}</span>
            <span className="text-[0.85cqw] text-white/35">{l}</span>
          </div>
        ))}
        <span className="rounded-full border border-white/15 px-[1.4cqw] py-[0.6cqw] text-[0.9cqw] text-white/70">
          View all work
        </span>
      </div>
    </div>
  );
}

function Dental() {
  return (
    <div className="flex h-full w-full flex-col bg-[#f6f7f9] px-[4cqw] py-[3cqw]">
      <Nav brand="NORTHWIND" links={['Services', 'Our Team', 'Locations']} cta="Book online" light />

      <div data-layer="type" className="mt-[3.6cqw] grid grid-cols-[1.1fr_0.9fr] items-center gap-[3cqw]">
        <div>
          <span className="inline-flex items-center gap-[0.6cqw] rounded-full bg-[#0f6d5f]/10 px-[1.2cqw] py-[0.55cqw] text-[0.9cqw] font-medium text-[#0f6d5f]">
            Accepting new patients
          </span>
          <h3 className="mt-[1.6cqw] text-[4.6cqw] font-semibold leading-[1.02] tracking-[-0.04em] text-[#111820]">
            Dentistry without
            <br />
            the waiting room.
          </h3>
          <p className="mt-[1.4cqw] max-w-[88%] text-[1.1cqw] leading-[1.65] text-black/50">
            Five neighbourhood practices, same-week appointments, and a booking flow that takes
            about thirty seconds.
          </p>
          <div className="mt-[2cqw] flex items-center gap-[1cqw]">
            <span className="rounded-full bg-[#0f6d5f] px-[1.8cqw] py-[0.9cqw] text-[1.05cqw] font-medium text-white">
              Book an appointment
            </span>
            <span className="text-[1.05cqw] font-medium text-black/60">Call (415) 555-0119</span>
          </div>
        </div>

        <div className="rounded-[1.3cqw] bg-white p-[1.4cqw] shadow-[0_2cqw_4cqw_-1.5cqw_rgba(0,0,0,0.22)]">
          <span className="text-[1cqw] font-semibold text-[#111820]">Choose a time</span>
          <div className="mt-[1.1cqw] grid grid-cols-4 gap-[0.6cqw]">
            {['Mon', 'Tue', 'Wed', 'Thu'].map((d, i) => (
              <div
                key={d}
                className={cn(
                  'rounded-[0.6cqw] py-[0.7cqw] text-center text-[0.85cqw] font-medium',
                  i === 1 ? 'bg-[#0f6d5f] text-white' : 'bg-black/[0.045] text-black/55',
                )}
              >
                {d}
              </div>
            ))}
          </div>
          <div className="mt-[0.9cqw] grid grid-cols-3 gap-[0.6cqw]">
            {['8:30', '10:15', '11:00', '1:45', '3:30', '4:15'].map((t, i) => (
              <div
                key={t}
                className={cn(
                  'rounded-[0.6cqw] border py-[0.65cqw] text-center text-[0.85cqw]',
                  i === 2
                    ? 'border-[#0f6d5f] bg-[#0f6d5f]/8 font-medium text-[#0f6d5f]'
                    : 'border-black/8 text-black/45',
                )}
              >
                {t}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div data-layer="grid" className="mt-auto grid grid-cols-4 gap-[1.2cqw] pt-[2.4cqw]">
        {['General care', 'Invisalign', 'Implants', 'Emergency'].map((s) => (
          <div key={s} className="rounded-[1cqw] border border-black/[0.07] bg-white p-[1.2cqw]">
            <div className="size-[2cqw] rounded-full bg-[#0f6d5f]/12" />
            <span className="mt-[0.9cqw] block text-[1cqw] font-medium text-[#111820]">{s}</span>
            <Bar dark w="80%" className="mt-[0.7cqw]" />
            <Bar dark w="55%" className="mt-[0.45cqw]" />
          </div>
        ))}
      </div>
    </div>
  );
}

function Interiors() {
  return (
    <div className="flex h-full w-full flex-col bg-[#11100e] px-[4cqw] py-[3cqw]">
      <Nav brand="HALCYON" links={['Portfolio', 'Approach', 'Press']} cta="Start a project" serif />

      <div data-layer="type" className="mt-[3cqw] text-center">
        <h3 className="font-editorial text-[6.8cqw] font-normal leading-[0.95] tracking-[-0.03em] text-[#f2ece2]">
          Considered rooms
          <br />
          for a <em className="italic text-accent">long life</em>
        </h3>
        <p className="mx-auto mt-[1.6cqw] max-w-[52%] text-[1.05cqw] leading-[1.7] text-[#f2ece2]/45">
          Residential interiors for clients who intend to stay. Full-service design, procurement and
          installation from concept to the final book on the shelf.
        </p>
      </div>

      <div data-layer="grid" className="mt-[2.8cqw] grid grid-cols-12 gap-[1.2cqw]">
        <Plate tone="cream" className="col-span-5 h-[15cqw] rounded-[0.9cqw]" />
        <Plate tone="clay" className="col-span-4 mt-[2.2cqw] h-[15cqw] rounded-[0.9cqw]" />
        <Plate tone="sage" className="col-span-3 h-[12cqw] rounded-[0.9cqw]" />
      </div>

      <div
        data-layer="stat"
        className="mt-auto flex items-end justify-between pt-[2cqw] text-[#f2ece2]/40"
      >
        <span className="text-[0.9cqw] uppercase tracking-[0.3em]">Selected 2019 — 2026</span>
        <span className="text-[0.9cqw] uppercase tracking-[0.3em]">Los Angeles · Aspen</span>
      </div>
    </div>
  );
}

function Commerce() {
  return (
    <div className="flex h-full w-full flex-col bg-[#fbfaf8] px-[4cqw] py-[2.6cqw]">
      <div data-layer="nav" className="flex items-center justify-between">
        <span className="font-editorial text-[1.6cqw] tracking-[0.06em] text-[#1a1714]">Auburn &amp; Sage</span>
        <div className="flex items-center gap-[2cqw] text-[1.05cqw] text-black/55">
          <span>Kitchen</span>
          <span>Table</span>
          <span>Linen</span>
          <span className="rounded-full bg-[#1a1714] px-[1.4cqw] py-[0.65cqw] text-white">Cart · 2</span>
        </div>
      </div>

      <div data-layer="type" className="mt-[2.4cqw] grid grid-cols-[0.95fr_1.05fr] gap-[2.4cqw]">
        <div className="flex flex-col justify-center">
          <span className="text-[0.9cqw] uppercase tracking-[0.28em] text-black/40">New · Stoneware</span>
          <h3 className="mt-[1.2cqw] text-[4.2cqw] font-semibold leading-[1.02] tracking-[-0.04em] text-[#1a1714]">
            Made to be
            <br />
            used daily.
          </h3>
          <p className="mt-[1.2cqw] max-w-[85%] text-[1.05cqw] leading-[1.6] text-black/50">
            Hand-finished ceramics fired in small batches. Dishwasher safe, because a beautiful bowl
            you are afraid to use is just decoration.
          </p>
          <div className="mt-[1.8cqw] flex items-center gap-[1.2cqw]">
            <span className="rounded-full bg-accent px-[1.8cqw] py-[0.9cqw] text-[1.05cqw] font-medium text-[#1a1714]">
              Shop the collection
            </span>
            <span className="text-[1.05cqw] text-black/45">Free shipping over $75</span>
          </div>
        </div>
        <Plate tone="cream" className="h-[22cqw] rounded-[1.2cqw]" />
      </div>

      <div data-layer="grid" className="mt-auto grid grid-cols-4 gap-[1.2cqw] pt-[2cqw]">
        {[
          ['Serving bowl', '$48', 'clay'],
          ['Dinner plate', '$32', 'sage'],
          ['Stone mug', '$26', 'cream'],
          ['Linen runner', '$64', 'slate'],
        ].map(([name, price, tone]) => (
          <div key={name} className="overflow-hidden rounded-[1cqw] bg-white shadow-[0_1cqw_2.4cqw_-1.4cqw_rgba(0,0,0,0.2)]">
            <Plate tone={tone as Tone} className="h-[8.4cqw] w-full" />
            <div className="flex items-center justify-between px-[1cqw] py-[0.85cqw]">
              <span className="text-[0.95cqw] text-[#1a1714]">{name}</span>
              <span className="text-[0.95cqw] font-semibold text-[#1a1714]">{price}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function Roofing() {
  return (
    <div className="flex h-full w-full flex-col bg-[#0d1219] px-[4cqw] py-[3cqw]">
      <Nav brand="RIDGELINE" links={['Roofing', 'Siding', 'Service areas']} cta="Free estimate" />

      <div data-layer="type" className="mt-[3.2cqw] grid grid-cols-[1.15fr_0.85fr] gap-[2.6cqw]">
        <div>
          <h3 className="text-[4.5cqw] font-semibold leading-[1.02] tracking-[-0.04em] text-white">
            A roof done right,
            <br />
            the first time.
          </h3>
          <p className="mt-[1.4cqw] max-w-[86%] text-[1.1cqw] leading-[1.6] text-white/45">
            Family-owned since 1998. Licensed, insured, and still answering the phone ourselves.
            Serving the greater Portland metro area.
          </p>
          <div className="mt-[2cqw] flex flex-wrap gap-[0.8cqw]">
            {['GAF Master Elite', '50-year warranty', 'Financing available'].map((t) => (
              <span
                key={t}
                className="rounded-full border border-white/12 px-[1.2cqw] py-[0.6cqw] text-[0.9cqw] text-white/60"
              >
                {t}
              </span>
            ))}
          </div>
        </div>

        <div className="rounded-[1.2cqw] border border-white/[0.08] bg-white/[0.035] p-[1.5cqw] backdrop-blur">
          <span className="text-[1.05cqw] font-semibold text-white">Get your estimate</span>
          <div className="mt-[1.1cqw] space-y-[0.7cqw]">
            {['Full name', 'Property address', 'Phone number'].map((f) => (
              <div
                key={f}
                className="rounded-[0.6cqw] border border-white/10 bg-white/[0.03] px-[1cqw] py-[0.85cqw] text-[0.9cqw] text-white/35"
              >
                {f}
              </div>
            ))}
          </div>
          <div className="mt-[1.1cqw] rounded-[0.6cqw] bg-accent py-[0.9cqw] text-center text-[0.95cqw] font-semibold text-[#0d1219]">
            Request estimate
          </div>
        </div>
      </div>

      <div data-layer="grid" className="mt-auto grid grid-cols-3 gap-[1.2cqw] pt-[2.4cqw]">
        {[
          ['1,400+', 'Roofs replaced'],
          ['4.9 ★', '312 Google reviews'],
          ['24 hrs', 'Emergency response'],
        ].map(([v, l]) => (
          <div key={l} className="rounded-[1cqw] border border-white/[0.07] bg-white/[0.025] p-[1.3cqw]">
            <span className="block text-[2cqw] font-semibold tracking-[-0.03em] text-accent">{v}</span>
            <span className="mt-[0.3cqw] block text-[0.9cqw] text-white/45">{l}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function Finance() {
  return (
    <div className="flex h-full w-full flex-col bg-[#f7f6f3] px-[4cqw] py-[3cqw]">
      <Nav brand="MERIDIAN CAPITAL" links={['Approach', 'Team', 'Insights']} cta="Client login" light />

      <div data-layer="type" className="mt-[3.4cqw] max-w-[68%]">
        <h3 className="font-editorial text-[4.8cqw] font-normal leading-[1.04] tracking-[-0.025em] text-[#14181f]">
          Independent advice,
          <br />
          measured in decades.
        </h3>
        <p className="mt-[1.5cqw] max-w-[80%] text-[1.1cqw] leading-[1.7] text-black/50">
          A fiduciary practice managing $840M for 190 families. No proprietary products, no sales
          targets, no commissions.
        </p>
      </div>

      <div data-layer="grid" className="mt-[2.6cqw] grid grid-cols-3 gap-[1.4cqw]">
        {[
          ['Wealth planning', 'Cash flow, tax and estate strategy reviewed annually.'],
          ['Portfolio management', 'Low-cost, globally diversified, rebalanced with discipline.'],
          ['Family governance', 'Preparing the next generation before the transfer, not after.'],
        ].map(([t, d]) => (
          <div key={t} className="border-t border-black/12 pt-[1.2cqw]">
            <span className="block text-[1.15cqw] font-semibold text-[#14181f]">{t}</span>
            <span className="mt-[0.6cqw] block text-[0.95cqw] leading-[1.6] text-black/45">{d}</span>
          </div>
        ))}
      </div>

      <div
        data-layer="stat"
        className="mt-auto flex items-center justify-between rounded-[1.1cqw] bg-[#14181f] px-[2cqw] py-[1.5cqw]"
      >
        <span className="max-w-[52%] text-[1.15cqw] leading-[1.5] text-white/85">
          Request our fee schedule and a sample financial plan.
        </span>
        <span className="rounded-full bg-white px-[1.6cqw] py-[0.8cqw] text-[1cqw] font-medium text-[#14181f]">
          Schedule a consultation
        </span>
      </div>
    </div>
  );
}

function Saas() {
  return (
    <div className="relative flex h-full w-full flex-col bg-[#070a10] px-[4cqw] py-[3cqw]">
      <div
        aria-hidden
        className="absolute left-1/2 top-[8cqw] size-[40cqw] -translate-x-1/2 rounded-full bg-[#2ee6a8] opacity-[0.10] blur-[9cqw]"
      />
      <Nav brand="VOLTA" links={['Network', 'Hardware', 'Pricing']} cta="Book a demo" />

      <div data-layer="type" className="relative mt-[3.4cqw] text-center">
        <span className="text-[0.9cqw] uppercase tracking-[0.3em] text-[#2ee6a8]">
          4,200 chargers · 38 states
        </span>
        <h3 className="mx-auto mt-[1.4cqw] max-w-[76%] text-[4.8cqw] font-semibold leading-[1.02] tracking-[-0.045em] text-white">
          Charging infrastructure that pays for itself.
        </h3>
        <p className="mx-auto mt-[1.4cqw] max-w-[54%] text-[1.05cqw] leading-[1.65] text-white/45">
          Site assessment, installation and revenue share in one contract. Your parking lot becomes
          an asset in about six weeks.
        </p>
      </div>

      <div
        data-layer="grid"
        className="relative mt-[2.6cqw] flex-1 overflow-hidden rounded-[1.2cqw] border border-white/[0.08] bg-white/[0.02]"
      >
        <div className="flex items-center justify-between border-b border-white/[0.07] px-[1.4cqw] py-[1cqw]">
          <span className="text-[1cqw] font-medium text-white/80">Network utilisation</span>
          <div className="flex gap-[0.6cqw]">
            {['24h', '7d', '30d'].map((r, i) => (
              <span
                key={r}
                className={cn(
                  'rounded-[0.4cqw] px-[0.8cqw] py-[0.4cqw] text-[0.8cqw]',
                  i === 1 ? 'bg-white/12 text-white' : 'text-white/35',
                )}
              >
                {r}
              </span>
            ))}
          </div>
        </div>
        <div className="flex h-[12cqw] items-end gap-[0.55cqw] px-[1.4cqw] pb-[1.2cqw] pt-[1.4cqw]">
          {[38, 52, 44, 61, 73, 58, 80, 66, 91, 77, 84, 96, 88, 72, 64, 79, 93, 85].map((h, i) => (
            <span
              key={i}
              className={cn('flex-1 rounded-t-[0.25cqw]', i > 13 ? 'bg-[#2ee6a8]' : 'bg-white/14')}
              style={{ height: `${h}%` }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

const variants: Record<MockupVariant, () => React.JSX.Element> = {
  studio: Studio,
  dental: Dental,
  interiors: Interiors,
  commerce: Commerce,
  roofing: Roofing,
  finance: Finance,
  saas: Saas,
};

/**
 * Renders a fully-composed, resolution-independent website mockup.
 * The parent must establish an inline-size container (handled here).
 */
export function SiteMockup({
  variant,
  className,
}: {
  variant: MockupVariant;
  className?: string;
}) {
  const Variant = variants[variant];
  return (
    <div
      aria-hidden
      className={cn('relative h-full w-full select-none overflow-hidden', className)}
      style={{ containerType: 'inline-size' }}
    >
      <Variant />
    </div>
  );
}
