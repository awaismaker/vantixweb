'use client';

import { useActionState } from 'react';
import { UploadCloud, X, CheckCircle2, AlertTriangle } from 'lucide-react';
import { importCsvAction, type ImportFormState } from '@/app/(admin)/admin/leads/actions';
import { Button, IconButton } from '@/components/admin/ui/Button';

const initialState: ImportFormState = { status: 'idle' };

/**
 * CSV import — a file upload with an inline report, not a separate route.
 * Owner-only (gated by the caller checking `leads:import` before rendering).
 */
export function ImportPanel({ onClose }: { onClose: () => void }) {
  const [state, formAction, isPending] = useActionState(importCsvAction, initialState);

  return (
    <div className="rounded-2xl border border-line bg-[linear-gradient(160deg,rgba(255,255,255,0.035),rgba(255,255,255,0.01))] p-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="text-[0.875rem] font-medium text-bone">Import leads from CSV</h3>
          <p className="mt-1 text-[0.75rem] leading-relaxed text-muted">
            Header row required, with at least <code className="text-bone/80">name</code> and{' '}
            <code className="text-bone/80">email</code> columns. Rows whose email already exists are
            skipped.
          </p>
        </div>
        <IconButton icon={<X className="size-4" />} label="Close" size="xs" onClick={onClose} />
      </div>

      <form action={formAction} className="mt-3 flex flex-wrap items-center gap-3">
        <input
          type="file"
          name="file"
          accept=".csv,text/csv"
          required
          className="text-[0.8125rem] text-muted file:mr-3 file:rounded-lg file:border file:border-line file:bg-white/[0.04] file:px-3 file:py-1.5 file:text-[0.8125rem] file:text-bone"
        />
        <Button type="submit" variant="primary" isLoading={isPending} leftIcon={<UploadCloud className="size-3.5" />}>
          {isPending ? 'Importing…' : 'Import'}
        </Button>
      </form>

      {state.status === 'success' && (
        <div className="mt-3 flex items-start gap-2.5 rounded-lg border border-emerald-400/25 bg-emerald-400/[0.06] p-3 text-[0.8125rem] text-bone/90">
          <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-300" />
          <div>
            <p>
              Imported {state.report.imported}, skipped {state.report.skipped}
              {state.report.errors.length > 0 && `, ${state.report.errors.length} row error(s)`}.
            </p>
            {state.report.errors.length > 0 && (
              <ul className="mt-1.5 space-y-0.5 text-[0.75rem] text-muted">
                {state.report.errors.slice(0, 5).map((e) => (
                  <li key={e.row}>
                    Row {e.row}: {e.message}
                  </li>
                ))}
                {state.report.errors.length > 5 && <li>…and {state.report.errors.length - 5} more.</li>}
              </ul>
            )}
          </div>
        </div>
      )}

      {state.status === 'error' && (
        <p role="alert" className="mt-3 flex items-start gap-2.5 rounded-lg border border-accent/25 bg-accent/[0.06] p-3 text-[0.8125rem] text-bone/90">
          <AlertTriangle className="mt-0.5 size-4 shrink-0 text-accent" />
          {state.message}
        </p>
      )}
    </div>
  );
}
