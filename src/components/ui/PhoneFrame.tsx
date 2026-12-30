import { cn } from '@/lib/utils';

export type MobileVariant = 'booking' | 'commerce' | 'lead';

/* ==========================================================================
   Mobile presentation.

   Most of these businesses are won on a phone, so showing only a desktop
   browser undersells the work. Like SiteMockup, everything is sized in `cqw`
   so one component is crisp whether it renders at 90px inside a card or
   full-bleed on a case-study page.
   ========================================================================== */

function Booking() {
  return (
    <div className="flex h-full w-full flex-col bg-[#f6f7f9] px-[6cqw] pb-[6cqw] pt-[9cqw]">
      <span className="text-[3.4cqw] font-semibold tracking-[0.18em] text-[#0f6d5f]">NORTHWIND</span>
      <p className="mt-[3cqw] text-[6.2cqw] font-semibold leading-[1.05] tracking-[-0.04em] text-[#111820]">
        Book in
        <br />
        30 seconds.
      </p>

      <div className="mt-[5cqw] rounded-[3cqw] bg-white p-[3.4cqw] shadow-[0_2cqw_5cqw_-2cqw_rgba(0,0,0,0.22)]">
        <span className="text-[2.9cqw] font-medium text-black/45">Select a time</span>
        <div className="mt-[2.6cqw] grid grid-cols-3 gap-[1.8cqw]">
          {['8:30', '10:15', '11:00', '1:45', '3:30', '4:15'].map((t, i) => (
            <span
              key={t}
              className={cn(
                'rounded-[1.8cqw] py-[2.2cqw] text-center text-[2.9cqw] font-medium',
                i === 2 ? 'bg-[#0f6d5f] text-white' : 'bg-black/[0.045] text-black/55',
              )}
            >
              {t}
            </span>
          ))}
        </div>
      </div>

      <div className="mt-auto rounded-full bg-[#0f6d5f] py-[3.4cqw] text-center text-[3.2cqw] font-semibold text-white">
        Confirm booking
      </div>
    </div>
  );
}

function Commerce() {
  return (
    <div className="flex h-full w-full flex-col bg-[#fbfaf8] px-[5cqw] pb-[5cqw] pt-[9cqw]">
      <div className="flex items-center justify-between">
        <span className="font-editorial text-[3.6cqw] tracking-[0.05em] text-[#1a1714]">Auburn &amp; Sage</span>
        <span className="rounded-full bg-[#1a1714] px-[2.6cqw] py-[1.2cqw] text-[2.5cqw] text-white">2</span>
      </div>

      <div className="mt-[4cqw] overflow-hidden rounded-[3cqw]">
        <div className="h-[34cqw] bg-[radial-gradient(120%_120%_at_25%_15%,#f6efe6_0%,#e2d5c4_50%,#bda88f_100%)]" />
      </div>

      <p className="mt-[3.6cqw] text-[4.6cqw] font-semibold leading-[1.1] tracking-[-0.03em] text-[#1a1714]">
        Serving bowl
      </p>
      <span className="mt-[1.2cqw] text-[3.4cqw] font-semibold text-[#1a1714]">$48</span>

      <div className="mt-auto rounded-full bg-accent py-[3.4cqw] text-center text-[3.2cqw] font-semibold text-[#1a1714]">
        Add to bag
      </div>
    </div>
  );
}

function Lead() {
  return (
    <div className="flex h-full w-full flex-col bg-[#0d1219] px-[5cqw] pb-[5cqw] pt-[9cqw]">
      <span className="text-[3.2cqw] font-semibold tracking-[0.2em] text-white/90">RIDGELINE</span>
      <p className="mt-[3cqw] text-[5.6cqw] font-semibold leading-[1.06] tracking-[-0.04em] text-white">
        Free roof
        <br />
        estimate.
      </p>

      <div className="mt-[4.5cqw] space-y-[2.2cqw]">
        {['Full name', 'Property address', 'Phone number'].map((f) => (
          <div
            key={f}
            className="rounded-[2cqw] border border-white/10 bg-white/[0.035] px-[3cqw] py-[3cqw] text-[2.9cqw] text-white/35"
          >
            {f}
          </div>
        ))}
      </div>

      <div className="mt-auto rounded-full bg-accent py-[3.4cqw] text-center text-[3.2cqw] font-semibold text-[#0d1219]">
        Get my estimate
      </div>
    </div>
  );
}

const variants: Record<MobileVariant, () => React.JSX.Element> = {
  booking: Booking,
  commerce: Commerce,
  lead: Lead,
};

/** A CSS handset: rounded shell, hairline bezel, notch, screen. */
export function PhoneFrame({
  variant,
  className,
}: {
  variant: MobileVariant;
  className?: string;
}) {
  const Variant = variants[variant];

  return (
    <div
      aria-hidden
      className={cn('relative aspect-[9/19] select-none', className)}
      style={{ containerType: 'inline-size' }}
    >
      {/* Shell */}
      <div
        className="absolute inset-0 rounded-[13cqw] p-[2cqw]"
        style={{
          background: 'linear-gradient(160deg,#4a5160 0%,#23272f 26%,#12151b 62%,#343a45 100%)',
          boxShadow:
            '0 0 0 1px rgba(255,255,255,0.1), 0 2px 1px rgba(255,255,255,0.2) inset, 0 40px 80px -30px rgba(0,0,0,0.95)',
        }}
      >
        {/* Screen */}
        <div className="relative h-full w-full overflow-hidden rounded-[11cqw] bg-ink">
          <Variant />

          {/* Notch */}
          <div className="absolute left-1/2 top-[1.6cqw] h-[4.4cqw] w-[26cqw] -translate-x-1/2 rounded-full bg-[#0a0c11]" />
          {/* Glass sheen */}
          <div className="absolute inset-0 bg-[linear-gradient(112deg,rgba(255,255,255,0.14)_0%,rgba(255,255,255,0.03)_24%,transparent_46%)]" />
        </div>
      </div>
    </div>
  );
}
