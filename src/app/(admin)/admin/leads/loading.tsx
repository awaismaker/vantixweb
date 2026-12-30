import { Skeleton, SkeletonTable } from '@/components/admin/ui/Skeleton';

/**
 * Automatic Suspense fallback for /admin/leads — shown while `searchLeads`
 * and `getDistinctSources` resolve. Shaped like the real page so nothing
 * jumps when the data arrives.
 */
export default function LeadsLoading() {
  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <div className="flex items-baseline justify-between gap-4">
        <div className="space-y-2">
          <Skeleton className="h-8 w-40" />
          <Skeleton className="h-4 w-72" />
        </div>
        <Skeleton className="hidden h-4 w-20 sm:block" />
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <Skeleton className="h-9 min-w-[14rem] flex-1" />
        <Skeleton className="h-9 w-36" />
        <Skeleton className="h-9 w-32" />
        <Skeleton className="h-9 w-32" />
      </div>

      <SkeletonTable rows={8} />
    </div>
  );
}
