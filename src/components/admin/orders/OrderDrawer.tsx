'use client';

import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  AlertTriangle,
  Building2,
  CalendarClock,
  CalendarDays,
  Check,
  Clock3,
  Globe2,
  Layers3,
  Loader2,
  Mail,
  MessageCircle,
  Phone,
  ReceiptText,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import {
  ORDER_STATUS_LABELS,
  ORDER_STATUSES,
  formatPkr,
  orderPlanTotal,
  whatsappHref,
  type OrderStatus,
  type ProjectOrder,
} from '@/lib/orders';
import { cn } from '@/lib/utils';
import { OrderStatusBadge } from './OrderStatusBadge';

export type OrderUpdatePatch = { status?: OrderStatus; adminNotes?: string | null };
export type OrderMutationResult = { ok: boolean; error?: string };

const submittedFormatter = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeStyle: 'short' });

export function OrderDrawer({
  order,
  canDelete,
  onClose,
  onUpdate,
  onDelete,
}: {
  order: ProjectOrder;
  canDelete: boolean;
  onClose: () => void;
  onUpdate: (id: string, patch: OrderUpdatePatch) => Promise<OrderMutationResult>;
  onDelete: (id: string) => Promise<OrderMutationResult>;
}) {
  const reduce = useReducedMotion();
  const closeRef = useRef<HTMLButtonElement>(null);
  const [status, setStatus] = useState<OrderStatus>(order.status);
  const [notes, setNotes] = useState(order.adminNotes ?? '');
  const [savingStatus, setSavingStatus] = useState(false);
  const [savingNotes, setSavingNotes] = useState(false);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [notesError, setNotesError] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const notesDirty = notes.trim() !== (order.adminNotes ?? '').trim();
  const whatsapp = whatsappHref(order.clientPhone);
  const planTotal = orderPlanTotal(order.plan, order.planDuration, order.domainDuration);

  useEffect(() => {
    setStatus(order.status);
  }, [order.id, order.status]);

  useEffect(() => {
    setNotes(order.adminNotes ?? '');
  }, [order.id, order.adminNotes]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose]);

  async function changeStatus(next: OrderStatus) {
    if (next === status || savingStatus) return;
    const previous = status;
    setStatus(next);
    setStatusError(null);
    setSavingStatus(true);
    const result = await onUpdate(order.id, { status: next });
    if (!result.ok) {
      setStatus(previous);
      setStatusError(result.error ?? 'Could not update the status.');
    }
    setSavingStatus(false);
  }

  async function saveNotes() {
    setNotesError(null);
    setSavingNotes(true);
    const result = await onUpdate(order.id, { adminNotes: notes });
    if (!result.ok) setNotesError(result.error ?? 'Could not save notes.');
    setSavingNotes(false);
  }

  async function handleDelete() {
    setDeleteError(null);
    setDeleting(true);
    const result = await onDelete(order.id);
    if (!result.ok) {
      setDeleteError(result.error ?? 'Could not delete this order.');
      setDeleting(false);
    }
  }

  return (
    <motion.div
      className="fixed inset-0 z-[90]"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: reduce ? 0 : 0.2 }}
    >
      <button
        type="button"
        aria-label="Close order details"
        onClick={onClose}
        className="absolute inset-0 h-full w-full cursor-default bg-ink/72 backdrop-blur-sm"
      />

      <motion.aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="order-drawer-title"
        initial={reduce ? undefined : { x: '100%' }}
        animate={{ x: 0 }}
        exit={reduce ? undefined : { x: '100%' }}
        transition={{ duration: reduce ? 0 : 0.34, ease: [0.16, 1, 0.3, 1] }}
        className="absolute inset-y-0 right-0 flex w-full max-w-xl flex-col border-l border-line bg-ink-2 shadow-[-32px_0_80px_-24px_rgba(0,0,0,0.9)]"
      >
        <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-5 sm:px-6">
          <div className="min-w-0">
            <p className="text-[0.625rem] font-medium uppercase tracking-[0.2em] text-muted-2">Project order</p>
            <h2
              id="order-drawer-title"
              className="mt-1 font-display text-[1.625rem] font-semibold tracking-[-0.035em] text-sheen tabular-nums"
            >
              {order.id}
            </h2>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <OrderStatusBadge status={status} />
              <span className="text-[0.75rem] text-muted-2">
                Submitted {submittedFormatter.format(new Date(order.createdAt))}
              </span>
            </div>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close order details"
            className="grid size-9 shrink-0 place-items-center rounded-lg border border-line text-muted transition-colors hover:border-line-2 hover:text-bone"
          >
            <X aria-hidden className="size-4" />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto">
          <div className="space-y-7 px-5 py-6 sm:px-6">
            {/* Contact ------------------------------------------------------ */}
            <section aria-labelledby="order-contact-heading">
              <SectionHeading id="order-contact-heading">Client contact</SectionHeading>
              <div className="mt-3 rounded-2xl border border-line bg-white/[0.02] p-4">
                <p className="font-display text-[1.0625rem] font-semibold tracking-[-0.02em] text-bone">
                  {order.clientName}
                </p>
                {order.companyName && (
                  <p className="mt-1 inline-flex items-center gap-1.5 text-[0.8125rem] text-muted">
                    <Building2 aria-hidden className="size-3.5 text-muted-2" />
                    {order.companyName}
                  </p>
                )}

                <div className="mt-4 grid gap-2 sm:grid-cols-2">
                  <a
                    href={`mailto:${order.clientEmail}?subject=${encodeURIComponent(`Project ${order.id} — ${order.serviceType}`)}`}
                    className="inline-flex h-10 min-w-0 items-center gap-2 rounded-lg border border-line bg-white/[0.025] px-3 text-[0.8125rem] text-bone transition-colors hover:border-accent/40 hover:bg-accent/[0.06]"
                  >
                    <Mail aria-hidden className="size-3.5 shrink-0 text-accent" />
                    <span className="truncate">{order.clientEmail}</span>
                  </a>

                  {order.clientPhone ? (
                    <a
                      href={`tel:${order.clientPhone.replace(/[^\d+]/g, '')}`}
                      className="inline-flex h-10 min-w-0 items-center gap-2 rounded-lg border border-line bg-white/[0.025] px-3 text-[0.8125rem] text-bone transition-colors hover:border-accent/40 hover:bg-accent/[0.06]"
                    >
                      <Phone aria-hidden className="size-3.5 shrink-0 text-accent" />
                      <span className="truncate">{order.clientPhone}</span>
                    </a>
                  ) : (
                    <span className="inline-flex h-10 items-center gap-2 rounded-lg border border-dashed border-line px-3 text-[0.8125rem] text-muted-2">
                      <Phone aria-hidden className="size-3.5" />
                      No phone provided
                    </span>
                  )}
                </div>

                {whatsapp && (
                  <a
                    href={whatsapp}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-emerald-400/25 bg-emerald-400/[0.06] px-3 text-[0.8125rem] font-medium text-emerald-300 transition-colors hover:border-emerald-400/40 hover:bg-emerald-400/[0.1]"
                  >
                    <MessageCircle aria-hidden className="size-3.5" />
                    Message on WhatsApp
                  </a>
                )}
              </div>
            </section>

            {/* Project meta ------------------------------------------------- */}
            <section aria-labelledby="order-meta-heading">
              <SectionHeading id="order-meta-heading">Project snapshot</SectionHeading>
              <dl className="mt-3 grid gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-2">
                <MetaCell icon={Clock3} label="Service" value={order.serviceType} />
                <MetaCell icon={Layers3} label="Plan" value={order.plan ?? order.budgetRange ?? '—'} />
                <MetaCell icon={CalendarClock} label="Hosting duration" value={order.planDuration ?? '—'} />
                <MetaCell icon={Globe2} label="Domain duration" value={order.domainDuration ?? '—'} />
                <MetaCell icon={CalendarDays} label="Timeline" value={order.timeline} />
                {planTotal !== null && (
                  <MetaCell icon={ReceiptText} label="Plan total" value={formatPkr(planTotal)} />
                )}
                <MetaCell
                  icon={Check}
                  label="Last updated"
                  value={submittedFormatter.format(new Date(order.updatedAt))}
                  className={planTotal !== null ? 'sm:col-span-2' : undefined}
                />
              </dl>
            </section>

            {/* Brief -------------------------------------------------------- */}
            <section aria-labelledby="order-brief-heading">
              <SectionHeading id="order-brief-heading">Project brief</SectionHeading>
              <div className="mt-3 rounded-2xl border border-line bg-white/[0.02] p-4">
                <p className="whitespace-pre-wrap text-[0.875rem] leading-relaxed text-muted">{order.projectDetails}</p>
              </div>
            </section>

            {/* Status ------------------------------------------------------- */}
            <section aria-labelledby="order-status-heading">
              <SectionHeading id="order-status-heading">Update status</SectionHeading>
              <div className="mt-3 flex items-center gap-3">
                <select
                  value={status}
                  disabled={savingStatus}
                  onChange={(event) => changeStatus(event.target.value as OrderStatus)}
                  aria-label="Order status"
                  className="h-10 flex-1 rounded-lg border border-line bg-white/[0.025] px-3 text-[0.8125rem] text-bone outline-none transition-colors hover:border-line-2 focus:border-accent/60 disabled:opacity-60 [&>option]:bg-ink-3"
                >
                  {ORDER_STATUSES.map((option) => (
                    <option key={option} value={option}>
                      {ORDER_STATUS_LABELS[option]}
                    </option>
                  ))}
                </select>
                {savingStatus && <Loader2 aria-hidden className="size-4 shrink-0 animate-spin text-muted" />}
              </div>
              {statusError && <p className="mt-2 text-[0.75rem] text-rose-300">{statusError}</p>}
              <p className="mt-2 text-[0.75rem] leading-relaxed text-muted-2">
                Changes are saved immediately and visible to everyone with dashboard access.
              </p>
            </section>

            {/* Notes -------------------------------------------------------- */}
            <section aria-labelledby="order-notes-heading">
              <div className="flex items-end justify-between gap-3">
                <SectionHeading id="order-notes-heading">Internal notes</SectionHeading>
                <span className="text-[0.6875rem] text-muted-2 tabular-nums">{notes.length}/8000</span>
              </div>
              <textarea
                value={notes}
                onChange={(event) => {
                  setNotes(event.target.value);
                  setNotesError(null);
                }}
                rows={5}
                placeholder="Call summary, scope assumptions, follow-up date — anything the studio needs to remember."
                className="mt-3 min-h-32 w-full resize-y rounded-xl border border-line bg-white/[0.025] px-3.5 py-3 text-[0.875rem] leading-relaxed text-bone placeholder:text-muted-2 transition-colors hover:border-line-2 focus:border-accent/60 focus:bg-white/[0.04] focus:outline-none"
              />
              {notesError && <p className="mt-2 text-[0.75rem] text-rose-300">{notesError}</p>}
              <div className="mt-3 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={saveNotes}
                  disabled={!notesDirty || savingNotes}
                  className={cn(
                    'inline-flex h-9 items-center gap-2 rounded-lg border px-3.5 text-[0.8125rem] font-medium transition-colors',
                    notesDirty
                      ? 'border-accent/40 bg-accent/10 text-accent hover:bg-accent/15'
                      : 'border-line bg-white/[0.02] text-muted-2',
                  )}
                >
                  {savingNotes ? (
                    <Loader2 aria-hidden className="size-3.5 animate-spin" />
                  ) : (
                    <Save aria-hidden className="size-3.5" />
                  )}
                  {savingNotes ? 'Saving…' : notesDirty ? 'Save notes' : 'Saved'}
                </button>
              </div>
            </section>

            {/* Danger zone -------------------------------------------------- */}
            {canDelete && (
              <section aria-labelledby="order-danger-heading" className="rounded-2xl border border-red-400/20 p-4">
                <h3 id="order-danger-heading" className="text-[0.6875rem] font-medium uppercase tracking-[0.16em] text-red-300">
                  Danger zone
                </h3>
                {!confirmDelete ? (
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                    <p className="text-[0.8125rem] leading-relaxed text-muted">
                      Remove spam or cancelled orders permanently.
                    </p>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(true)}
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-red-400/25 bg-red-400/[0.06] px-3 text-[0.75rem] font-medium text-red-300 transition-colors hover:border-red-400/40 hover:bg-red-400/[0.11]"
                    >
                      <Trash2 aria-hidden className="size-3.5" />
                      Delete order
                    </button>
                  </div>
                ) : (
                  <div className="mt-3 rounded-xl border border-red-400/25 bg-red-400/[0.06] p-3">
                    <p className="flex items-start gap-2 text-[0.8125rem] leading-relaxed text-red-200">
                      <AlertTriangle aria-hidden className="mt-0.5 size-4 shrink-0" />
                      Delete <strong className="font-semibold">{order.id}</strong> permanently? This cannot be undone.
                    </p>
                    <div className="mt-3 flex flex-wrap justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(false)}
                        disabled={deleting}
                        className="inline-flex h-8 items-center rounded-lg border border-line px-3 text-[0.75rem] text-muted transition-colors hover:border-line-2 hover:text-bone disabled:opacity-50"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={handleDelete}
                        disabled={deleting}
                        className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-red-400/35 bg-red-400/15 px-3 text-[0.75rem] font-medium text-red-200 transition-colors hover:bg-red-400/25 disabled:opacity-60"
                      >
                        {deleting ? (
                          <Loader2 aria-hidden className="size-3.5 animate-spin" />
                        ) : (
                          <Trash2 aria-hidden className="size-3.5" />
                        )}
                        {deleting ? 'Deleting…' : 'Delete permanently'}
                      </button>
                    </div>
                    {deleteError && <p className="mt-2 text-[0.75rem] text-red-300">{deleteError}</p>}
                  </div>
                )}
              </section>
            )}
          </div>
        </div>
      </motion.aside>
    </motion.div>
  );
}

function SectionHeading({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <h3 id={id} className="text-[0.6875rem] font-medium uppercase tracking-[0.16em] text-muted-2">
      {children}
    </h3>
  );
}

function MetaCell({
  icon: Icon,
  label,
  value,
  className,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  className?: string;
}) {
  return (
    <div className={cn('bg-ink-2/80 px-4 py-3.5', className)}>
      <dt className="inline-flex items-center gap-1.5 text-[0.625rem] uppercase tracking-[0.14em] text-muted-2">
        <Icon aria-hidden className="size-3" />
        {label}
      </dt>
      <dd className="mt-1.5 text-[0.8125rem] font-medium text-bone">{value}</dd>
    </div>
  );
}
