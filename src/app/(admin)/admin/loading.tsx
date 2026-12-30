import { Skeleton, SkeletonStatCard, SkeletonPanel } from '@/components/admin/ui/Skeleton';

/**
 * Automatic Suspense fallback for /admin — shown while the dashboard's four
 * service calls resolve. Shaped like the real layout so nothing jumps when
 * the data arrives: same header height, same eight-card grid, same panel
 * rhythm below it.
 */
export default function DashboardLoading() {
  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div className="space-y-2">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-8 w-56" />
          <Skeleton className="h-4 w-80" />
        </div>
        <div className="flex gap-2.5">
          <Skeleton className="h-10 w-32 rounded-lg" />
          <Skeleton className="h-10 w-24 rounded-lg" />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <SkeletonStatCard key={i} />
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <SkeletonPanel lines={4} />
        <SkeletonPanel lines={4} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_1.4fr]">
        <SkeletonPanel lines={4} />
        <SkeletonPanel lines={6} />
      </div>
    </div>
  );
}
