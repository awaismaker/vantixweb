import { cn } from '@/lib/utils';

/** A single shimmering placeholder block. Compose into shapes per-page. */
export function Skeleton({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return <div className={cn('skeleton rounded-lg', className)} style={style} aria-hidden />;
}

/** A KPI-card-shaped placeholder, for the dashboard's Suspense fallback. */
export function SkeletonStatCard() {
  return (
    <div className="rounded-2xl border border-line bg-[linear-gradient(160deg,rgba(255,255,255,0.03),rgba(255,255,255,0.01))] p-5">
      <div className="flex items-center justify-between">
        <Skeleton className="h-3 w-20" />
        <Skeleton className="size-9 rounded-xl" />
      </div>
      <Skeleton className="mt-4 h-8 w-16" />
      <Skeleton className="mt-3 h-3 w-28" />
    </div>
  );
}

/** A Panel-shaped placeholder for chart/list regions. */
export function SkeletonPanel({ lines = 5, className }: { lines?: number; className?: string }) {
  return (
    <div className={cn('overflow-hidden rounded-2xl border border-line', className)}>
      <div className="flex items-center justify-between border-b border-line px-6 py-5">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-4 w-16" />
      </div>
      <div className="space-y-3 p-6">
        {Array.from({ length: lines }).map((_, i) => (
          <Skeleton key={i} className="h-3.5 w-full" style={{ opacity: 1 - i * 0.08 }} />
        ))}
      </div>
    </div>
  );
}

/** A table-shaped placeholder — mirrors the real leads table's row rhythm. */
export function SkeletonTable({ rows = 8 }: { rows?: number }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-line">
      <div className="h-11 border-b border-line bg-white/[0.02]" />
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center gap-4 border-b border-line/60 px-4 py-3.5 last:border-0">
          <Skeleton className="size-4 rounded" />
          <div className="flex-1 space-y-1.5">
            <Skeleton className="h-3 w-1/3" />
            <Skeleton className="h-2.5 w-1/4" />
          </div>
          <Skeleton className="h-5 w-16 rounded-full" />
          <Skeleton className="h-5 w-14 rounded-full" />
          <Skeleton className="h-3 w-20" />
        </div>
      ))}
    </div>
  );
}
