import { cn } from '@/lib/utils';

/**
 * A CSS-built laptop. Elements are tagged with `data-mb` so the hero's GSAP
 * timeline can dissolve the hardware (bezel, base, glare) while the screen
 * content scales up to fill the viewport.
 */
export function MacBook({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('relative w-full', className)}>
      {/* ---- Lid ---- */}
      <div data-mb="bezel" className="relative rounded-[1.15rem] p-[1.15%] pb-[2.4%]">
        {/* The aluminium itself lives in its own layer so the hero timeline can
            dissolve the hardware with a plain opacity tween — no reflow. */}
        <div
          aria-hidden
          data-mb="bezel-bg"
          className="absolute inset-0 rounded-[1.15rem]"
          style={{
            background: 'linear-gradient(158deg,#454b58 0%,#23272f 24%,#12151b 60%,#31363f 100%)',
            boxShadow:
              '0 0 0 1px rgba(255,255,255,0.1), 0 2px 1px rgba(255,255,255,0.2) inset, ' +
              '0 -1px 1px rgba(0,0,0,0.6) inset, 0 70px 140px -50px rgba(0,0,0,0.98)',
          }}
        />
        {/* Warm rim light along the lower-left edge — picks up the accent from
            the ambient glow so the aluminium reads as metal in a lit room. */}
        <div
          aria-hidden
          data-mb="bezel-bg"
          className="absolute inset-0 rounded-[1.15rem] opacity-70"
          style={{
            background:
              'linear-gradient(28deg, rgba(254,119,67,0.4) 0%, rgba(254,119,67,0.06) 16%, transparent 34%)',
            mixBlendMode: 'screen',
          }}
        />

        {/* camera */}
        <div
          aria-hidden
          data-mb="bezel-detail"
          className="absolute left-1/2 top-[0.42%] z-20 size-[0.28rem] -translate-x-1/2 rounded-full bg-[#0a0c11] ring-1 ring-white/10"
        />

        {/* ---- Screen ---- */}
        <div
          data-mb="screen"
          className="relative overflow-hidden rounded-[0.55rem] bg-ink shadow-[0_0_0_1px_rgba(0,0,0,0.9)_inset]"
        >
          <div className="aspect-16/10 w-full">{children}</div>

          {/* Specular glare across the glass */}
          <div
            aria-hidden
            data-mb="glare"
            className="pointer-events-none absolute inset-0 z-10 bg-[linear-gradient(104deg,rgba(255,255,255,0.10)_0%,rgba(255,255,255,0.03)_22%,transparent_42%,transparent_100%)]"
          />
          {/* Warm bounce light from the accent, sitting on the glass */}
          <div
            aria-hidden
            data-mb="glare"
            className="pointer-events-none absolute inset-0 z-10 opacity-70 mix-blend-screen"
            style={{
              background:
                'radial-gradient(60% 50% at var(--gx,70%) var(--gy,10%), rgba(254,119,67,0.16), transparent 70%)',
            }}
          />
          {/* Vignette so the panel reads as glass, not paper */}
          <div
            aria-hidden
            data-mb="glare"
            className="pointer-events-none absolute inset-0 z-10 shadow-[0_0_60px_10px_rgba(0,0,0,0.45)_inset]"
          />
        </div>

        {/* Chin + wordmark */}
        <div
          aria-hidden
          data-mb="bezel-detail"
          className="absolute bottom-[0.55%] left-1/2 -translate-x-1/2 text-[0.5rem] font-medium tracking-[0.28em] text-white/22"
        >
          VANTAGE
        </div>
      </div>

      {/* ---- Base ---- */}
      <div aria-hidden data-mb="base" className="relative mx-auto -mt-px w-[108%] -translate-x-[3.7%]">
        <div
          className="h-[1.05vw] min-h-[9px] w-full"
          style={{
            clipPath: 'polygon(0.6% 0%, 99.4% 0%, 96.4% 100%, 3.6% 100%)',
            background: 'linear-gradient(180deg,#4a5160 0%,#2b303b 34%,#1a1e26 100%)',
            boxShadow: '0 1px 0 rgba(255,255,255,0.22) inset',
          }}
        />
        {/* Thumb notch */}
        <div
          className="mx-auto h-[0.35vw] min-h-[3px] w-[13%] rounded-b-[0.4rem]"
          style={{ background: 'linear-gradient(180deg,#20242d,#0e1116)' }}
        />

        {/* Two-part ground shadow: a tight dark contact patch directly under the
            base, plus a wide soft ambient one. A single blurred ellipse reads as
            a grey smudge; this reads as an object resting on a surface. */}
        <div className="mx-auto mt-[0.5vw] h-[1.1vw] w-[62%] rounded-[50%] bg-black/75 blur-[10px]" />
        <div className="mx-auto -mt-[0.6vw] h-[2.6vw] w-[94%] rounded-[50%] bg-black/55 blur-[34px]" />
        {/* Warm bounce on the surface, echoing the accent glow behind */}
        <div className="mx-auto -mt-[1.6vw] h-[1.4vw] w-[46%] rounded-[50%] bg-accent/22 blur-[26px]" />
      </div>
    </div>
  );
}
