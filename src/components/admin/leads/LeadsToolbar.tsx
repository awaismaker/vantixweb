'use client';

import { useCallback, useEffect, useRef, useState, useTransition } from 'react';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import { Search, Download, Upload, X } from 'lucide-react';
import { BUDGET_OPTIONS } from '@/lib/validation/lead';
import { STATUS_LABELS } from '@/lib/leads';
import { cn } from '@/lib/utils';
import { ImportPanel } from './ImportPanel';
import { Select } from '@/components/admin/ui/Select';
import { Button, SplitButtonLink } from '@/components/admin/ui/Button';

const STATUS_FILTER_OPTIONS: { value: string; label: string }[] = [
  { value: '', label: 'Active pipeline' },
  { value: 'ALL', label: 'All statuses' },
  ...Object.entries(STATUS_LABELS).map(([value, label]) => ({ value, label })),
];

const SORT_OPTIONS = [
  { value: 'createdAt:desc', label: 'Newest first' },
  { value: 'createdAt:asc', label: 'Oldest first' },
  { value: 'name:asc', label: 'Name A–Z' },
  { value: 'name:desc', label: 'Name Z–A' },
  { value: 'status:asc', label: 'Status' },
];

/**
 * The inbox's search + filter + sort controls.
 *
 * Every control writes to the URL's search params rather than component
 * state, and the leads list page (a Server Component) reads those params to
 * run its query. That keeps the actual data-fetching server-side — this
 * component's only job is building the next URL, which is why it needs no
 * data of its own beyond the option lists and the current params.
 */
export function LeadsToolbar({
  sources,
  canExport,
  canImport,
}: {
  sources: string[];
  canExport: boolean;
  canImport: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const [query, setQuery] = useState(searchParams.get('q') ?? '');
  const [importOpen, setImportOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const currentSort = `${searchParams.get('sort') ?? 'createdAt'}:${searchParams.get('dir') ?? 'desc'}`;

  const setParam = useCallback(
    (key: string, value: string) => {
      const next = new URLSearchParams(searchParams.toString());
      if (value) next.set(key, value);
      else next.delete(key);
      next.delete('page'); // any filter change resets to page 1
      startTransition(() => router.push(`${pathname}?${next.toString()}`));
    },
    [pathname, router, searchParams],
  );

  // Debounced search — waits for a pause in typing before touching the URL.
  useEffect(() => {
    const handle = setTimeout(() => {
      if (query !== (searchParams.get('q') ?? '')) setParam('q', query);
    }, 350);
    return () => clearTimeout(handle);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  // Keyboard shortcuts: "/" focuses search, Escape clears it. Modest and
  // genuinely useful rather than a full row-navigation scheme, which risks
  // fighting the browser's own focus and scroll behaviour for little gain on
  // an admin inbox this size.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      const isTyping = target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT';

      if (event.key === '/' && !isTyping) {
        event.preventDefault();
        searchInputRef.current?.focus();
      }
      if (event.key === 'Escape' && target === searchInputRef.current) {
        setQuery('');
        searchInputRef.current?.blur();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const exportHref = (format: 'csv' | 'json') => {
    const next = new URLSearchParams();
    if (searchParams.get('q')) next.set('q', searchParams.get('q')!);
    if (searchParams.get('status') && searchParams.get('status') !== 'ALL') next.set('status', searchParams.get('status')!);
    if (searchParams.get('budget')) next.set('budget', searchParams.get('budget')!);
    if (searchParams.get('source')) next.set('source', searchParams.get('source')!);
    if (searchParams.get('status') === 'ALL') next.set('includeArchived', '1');
    next.set('format', format);
    return `/admin/leads/export?${next.toString()}`;
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative min-w-[14rem] flex-1">
          <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-2" />
          <input
            ref={searchInputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, email, company, phone, message… (press /)"
            className={cn(
              'h-9 w-full rounded-lg border border-line bg-white/[0.025] pl-9 pr-3 text-[0.8125rem] text-bone',
              'transition-colors duration-200 hover:border-line-2 focus:border-accent/60 focus:bg-white/[0.045] focus:outline-none',
            )}
            aria-label="Search leads"
          />
        </div>

        <Select
          uiSize="sm"
          wrapperClassName="shrink-0"
          value={searchParams.get('status') ?? ''}
          onChange={(e) => setParam('status', e.target.value)}
          aria-label="Filter by status"
        >
          {STATUS_FILTER_OPTIONS.map((opt) => (
            <option key={opt.value || 'active'} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </Select>

        <Select
          uiSize="sm"
          wrapperClassName="shrink-0"
          value={searchParams.get('budget') ?? ''}
          onChange={(e) => setParam('budget', e.target.value)}
          aria-label="Filter by budget"
        >
          <option value="">Any budget</option>
          {BUDGET_OPTIONS.map((b) => (
            <option key={b} value={b}>
              {b}
            </option>
          ))}
        </Select>

        {sources.length > 0 && (
          <Select
            uiSize="sm"
            wrapperClassName="shrink-0"
            value={searchParams.get('source') ?? ''}
            onChange={(e) => setParam('source', e.target.value)}
            aria-label="Filter by source"
          >
            <option value="">Any source</option>
            {sources.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </Select>
        )}

        <Select
          uiSize="sm"
          wrapperClassName="shrink-0"
          value={currentSort}
          onChange={(e) => {
            const [field, dir] = e.target.value.split(':');
            const next = new URLSearchParams(searchParams.toString());
            next.set('sort', field!);
            next.set('dir', dir!);
            next.delete('page');
            startTransition(() => router.push(`${pathname}?${next.toString()}`));
          }}
          aria-label="Sort"
        >
          {SORT_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </Select>

        {(searchParams.get('q') || searchParams.get('status') || searchParams.get('budget') || searchParams.get('source')) && (
          <Button
            variant="ghost"
            onClick={() => {
              setQuery('');
              startTransition(() => router.push(pathname));
            }}
            leftIcon={<X className="size-3.5" />}
          >
            Clear
          </Button>
        )}

        <div className="ml-auto flex items-center gap-2">
          {canImport && (
            <Button variant="secondary" onClick={() => setImportOpen((v) => !v)} leftIcon={<Upload className="size-3.5" />}>
              Import
            </Button>
          )}
          {canExport && (
            <SplitButtonLink
              options={[
                { label: 'CSV', href: exportHref('csv'), icon: <Download className="size-3.5" /> },
                { label: 'JSON', href: exportHref('json') },
              ]}
            />
          )}
        </div>
      </div>

      {isPending && (
        <div className="h-0.5 w-full overflow-hidden rounded-full bg-line">
          <div className="h-full w-1/3 animate-pulse rounded-full bg-accent" />
        </div>
      )}

      {importOpen && canImport && <ImportPanel onClose={() => setImportOpen(false)} />}
    </div>
  );
}
