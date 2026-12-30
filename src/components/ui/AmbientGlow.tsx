import { cn } from '@/lib/utils';

type AmbientGlowProps = {
  className?: string;
  /** 0–1 */
  intensity?: number;
  color?: 'accent' | 'cool';
  animated?: boolean;
};

/**
 * A soft radial light source. Purely decorative, always aria-hidden, and
 * blurred rather than gradient-filled so it reads as light, not as a shape.
 */
export function AmbientGlow({
  className,
  intensity = 0.5,
  color = 'accent',
  animated = false,
}: AmbientGlowProps) {
  return (
    <div
      aria-hidden
      className={cn(
        'pointer-events-none absolute rounded-full blur-[110px]',
        color === 'accent' ? 'bg-accent' : 'bg-[#4a6bff]',
        animated && 'animate-float-slower',
        className,
      )}
      style={{ opacity: intensity }}
    />
  );
}

/** Hairline grid + vignette used behind quiet content sections. */
export function GridBackdrop({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cn('pointer-events-none absolute inset-0 overflow-hidden', className)}>
      <div className="bg-grid absolute inset-0 opacity-40 [mask-image:radial-gradient(ellipse_60%_50%_at_50%_40%,black,transparent)]" />
    </div>
  );
}
