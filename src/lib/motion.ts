/**
 * Shared motion vocabulary.
 *
 * One set of eases and durations for the whole site. Consistency is most of
 * what separates "designed motion" from "a page with animations on it" — if
 * two sections decelerate differently, the site feels assembled rather than
 * authored.
 */
export const EASE = {
  /** Long, confident deceleration. The house ease for entrances. */
  out: 'expo.out',
  /** Shorter settle, for smaller elements and hover states. */
  soft: 'power3.out',
  /** Symmetrical, for reveals that travel in and out. */
  inOut: 'power2.inOut',
  /** Scrubbed motion must be linear — the scroll wheel supplies the easing. */
  scrub: 'none',
} as const;

export const DUR = {
  fast: 0.55,
  base: 1.05,
  slow: 1.4,
} as const;

/**
 * Entrance trigger point. 88% means "start when the element's top is 12% up
 * from the bottom edge" — late enough that it never fires off-screen, early
 * enough that it has finished by the time the element is properly in view.
 */
export const ENTER_START = 'top 88%';

/**
 * Splits a display figure into an animatable number plus its decoration, e.g.
 * "+184%" → { prefix: "+", value: 184, suffix: "%" }.
 *
 * Returns null for anything that is not a single number with optional
 * decoration ("99 / 100", "WCAG 2.2 AA", "Zero"), so those render untouched
 * rather than being mangled by a counter.
 */
export function parseFigure(input: string) {
  const match = /^(\D*?)([\d,]+(?:\.\d+)?)(\D*)$/.exec(input.trim());
  if (!match) return null;

  const [, prefix = '', raw = '', suffix = ''] = match;
  const grouped = raw.includes(',');
  const numeric = Number(raw.replace(/,/g, ''));
  if (!Number.isFinite(numeric)) return null;

  const decimals = raw.split('.')[1]?.length ?? 0;

  return { prefix, suffix, value: numeric, decimals, grouped };
}

/**
 * Start value for a counter that keeps the rendered character count identical
 * from the first frame to the last. Combined with tabular numerals this makes
 * counting up completely free of layout shift — 1,000 → 1,499 never reflows,
 * whereas 0 → 1,499 would jump four times.
 */
export function counterStart(value: number) {
  if (value < 1) return 0;
  const digits = Math.floor(Math.abs(value)).toString().length;
  return Math.pow(10, digits - 1);
}

export function formatFigure(
  value: number,
  { decimals, grouped }: { decimals: number; grouped: boolean },
) {
  return grouped
    ? value.toLocaleString('en-US', {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      })
    : value.toFixed(decimals);
}
