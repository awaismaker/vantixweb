import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

const navBtn =
  'grid size-8 place-items-center rounded-lg border border-line text-muted transition-colors duration-150 hover:border-line-2 hover:bg-white/[0.04] hover:text-bone';

/**
 * Plain `<Link>`-based pager — no client component needed, since paging is
 * just navigating to a different `?page=` value the server component reads.
 */
export function Pagination({
  page,
  pageCount,
  total,
  pageSize,
  buildHref,
}: {
  page: number;
  pageCount: number;
  total: number;
  pageSize: number;
  buildHref: (page: number) => string;
}) {
  if (pageCount <= 1) {
    return (
      <p className="px-1 text-[0.8125rem] text-muted-2">
        {total} lead{total === 1 ? '' : 's'}
      </p>
    );
  }

  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 px-1">
      <p className="text-[0.8125rem] text-muted-2">
        {from}–{to} of {total}
      </p>
      <nav aria-label="Pagination" className="flex items-center gap-1.5">
        <Link
          href={buildHref(Math.max(1, page - 1))}
          aria-disabled={page === 1}
          aria-label="Previous page"
          className={cn(navBtn, page === 1 && 'pointer-events-none opacity-40')}
        >
          <ChevronLeft className="size-4" />
        </Link>
        <span className="min-w-[3.5rem] px-2 text-center text-[0.8125rem] text-bone tnum">
          {page} / {pageCount}
        </span>
        <Link
          href={buildHref(Math.min(pageCount, page + 1))}
          aria-disabled={page === pageCount}
          aria-label="Next page"
          className={cn(navBtn, page === pageCount && 'pointer-events-none opacity-40')}
        >
          <ChevronRight className="size-4" />
        </Link>
      </nav>
    </div>
  );
}
