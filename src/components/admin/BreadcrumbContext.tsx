'use client';

import { createContext, useContext, useEffect, useState } from 'react';

/**
 * Lets a leaf page (a Server Component) put a trailing breadcrumb segment —
 * a lead's name, say — into the topbar it does not render itself.
 *
 * The topbar is owned by the shared admin layout, several levels above any
 * individual page, so there is no prop to pass a per-page label through.
 * Context solves exactly this "leaf influences shared chrome" problem: the
 * page renders the tiny client `<SetBreadcrumb>` component below, which
 * writes into context on mount and clears itself on unmount, so navigating
 * away from a lead's page can never leave its name stuck in the header.
 */
const BreadcrumbContext = createContext<{ extra: string | null; setExtra: (v: string | null) => void } | null>(null);

export function BreadcrumbProvider({ children }: { children: React.ReactNode }) {
  const [extra, setExtra] = useState<string | null>(null);
  return <BreadcrumbContext.Provider value={{ extra, setExtra }}>{children}</BreadcrumbContext.Provider>;
}

function useBreadcrumbContext() {
  const ctx = useContext(BreadcrumbContext);
  if (!ctx) throw new Error('useBreadcrumbContext must be used within BreadcrumbProvider');
  return ctx;
}

export function useBreadcrumbExtra(): string | null {
  return useBreadcrumbContext().extra;
}

/** Render from within a page to add a trailing breadcrumb segment, e.g. a record's name. */
export function SetBreadcrumb({ label }: { label: string }) {
  const { setExtra } = useBreadcrumbContext();
  useEffect(() => {
    setExtra(label);
    return () => setExtra(null);
  }, [label, setExtra]);
  return null;
}
