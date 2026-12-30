import Link from 'next/link';
import { cn } from '@/lib/utils';
import { site } from '@/lib/site';

/** The mark: a chevron cut from a rounded square — "vantage point". */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden className={cn('size-8', className)}>
      <defs>
        <linearGradient id="vg-mark" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FE7743" />
          <stop offset="100%" stopColor="#D95A26" />
        </linearGradient>
      </defs>
      <rect x="0.75" y="0.75" width="30.5" height="30.5" rx="9" fill="url(#vg-mark)" />
      <path
        d="M9 10.5 16 21.5 23 10.5"
        fill="none"
        stroke="#0B0F19"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Logo({ className, onNavigate }: { className?: string; onNavigate?: () => void }) {
  return (
    <Link
      href="/"
      onClick={onNavigate}
      aria-label={`${site.name} — home`}
      className={cn('group inline-flex items-center gap-2.5', className)}
    >
      <LogoMark className="size-7 transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:rotate-[-8deg]" />
      <span className="font-display text-[1.0625rem] font-semibold tracking-[-0.03em] text-bone">
        {site.wordmark}
      </span>
    </Link>
  );
}
