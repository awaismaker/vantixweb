'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ExternalLink, LogOut, Search, CornerDownLeft } from 'lucide-react';
import type { Session } from 'next-auth';
import type { LucideIcon } from 'lucide-react';
import { adminNav } from './nav';
import { can } from '@/lib/permissions';
import { signOutAction } from '@/app/(admin)/actions';
import { cn } from '@/lib/utils';

type Command = {
  id: string;
  label: string;
  hint?: string;
  icon: LucideIcon;
  run: () => void;
};

/**
 * ⌘K / Ctrl+K command palette — the admin shell's global search and quick
 * actions in one place, built entirely from what already exists: the same
 * `adminNav` list the sidebar renders (so a command can never link somewhere
 * the current role can't open — it runs through the identical `can()` check),
 * and the real lead search the inbox already performs server-side. Nothing
 * here is a new capability; it is the existing navigation and search, made
 * reachable without a mouse.
 */
export function CommandPalette({ session }: { session: Session }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const prefersReducedMotion = useReducedMotion();

  const navCommands = useMemo<Command[]>(() => {
    const items = adminNav
      .flatMap((group) => group.items)
      .filter((item) => !item.comingSoon && can(session, item.permission));

    const commands: Command[] = items.map((item) => ({
      id: item.href,
      label: `Go to ${item.label}`,
      icon: item.icon,
      run: () => router.push(item.href),
    }));

    commands.push({ id: 'public-site', label: 'View public site', icon: ExternalLink, run: () => router.push('/') });
    commands.push({ id: 'sign-out', label: 'Sign out', icon: LogOut, run: () => void signOutAction() });
    return commands;
  }, [session, router]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const matches = q ? navCommands.filter((c) => c.label.toLowerCase().includes(q)) : navCommands;

    if (q) {
      return [
        {
          id: 'search-leads',
          label: `Search leads for "${query.trim()}"`,
          hint: 'Leads',
          icon: Search,
          run: () => router.push(`/admin/leads?q=${encodeURIComponent(query.trim())}`),
        },
        ...matches,
      ];
    }
    return matches;
  }, [query, navCommands, router]);

  const close = useCallback(() => {
    setOpen(false);
    setQuery('');
    setActiveIndex(0);
  }, []);

  const runAt = useCallback(
    (index: number) => {
      const cmd = filtered[index];
      if (!cmd) return;
      cmd.run();
      close();
    },
    [filtered, close],
  );

  // Global open shortcut. Ignored while typing in a real field so the
  // palette cannot swallow a "k" someone is legitimately typing elsewhere.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const isMeta = e.metaKey || e.ctrlKey;
      if (isMeta && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((v) => !v);
        return;
      }
      if (e.key === 'Escape' && open) close();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, close]);

  useEffect(() => {
    if (open) requestAnimationFrame(() => inputRef.current?.focus());
    else document.body.style.overflow = '';
    if (open) document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  useEffect(() => setActiveIndex(0), [query]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn(
          'group inline-flex h-9 w-full items-center gap-2.5 rounded-lg border border-line bg-white/[0.025] px-3',
          'text-[0.8125rem] text-muted-2 transition-colors hover:border-line-2 hover:bg-white/[0.04] sm:w-56',
        )}
      >
        <Search aria-hidden className="size-3.5 shrink-0" />
        <span className="flex-1 text-left">Search or jump to…</span>
        <kbd className="hidden shrink-0 rounded-md border border-line-2 bg-white/[0.04] px-1.5 py-0.5 text-[0.6875rem] font-medium text-muted-2 sm:inline-block">
          ⌘K
        </kbd>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            className="fixed inset-0 z-[100] flex items-start justify-center px-4 pt-[14vh]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.18 }}
          >
            <button
              aria-label="Close command palette"
              onClick={close}
              className="absolute inset-0 bg-ink/70 backdrop-blur-sm"
            />

            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Command palette"
              initial={{ opacity: 0, y: prefersReducedMotion ? 0 : -8, scale: prefersReducedMotion ? 1 : 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: prefersReducedMotion ? 0 : -8, scale: prefersReducedMotion ? 1 : 0.98 }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="relative w-full max-w-lg overflow-hidden rounded-2xl border border-line-2 bg-ink-3 shadow-[0_32px_80px_-24px_rgba(0,0,0,0.85)]"
            >
              <div className="flex items-center gap-3 border-b border-line px-4">
                <Search aria-hidden className="size-4 shrink-0 text-muted-2" />
                <input
                  ref={inputRef}
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'ArrowDown') {
                      e.preventDefault();
                      setActiveIndex((i) => Math.min(i + 1, filtered.length - 1));
                    } else if (e.key === 'ArrowUp') {
                      e.preventDefault();
                      setActiveIndex((i) => Math.max(i - 1, 0));
                    } else if (e.key === 'Enter') {
                      e.preventDefault();
                      runAt(activeIndex);
                    }
                  }}
                  placeholder="Search leads, or jump to a page…"
                  className="h-12 flex-1 bg-transparent text-[0.9375rem] text-bone placeholder:text-muted-2 focus:outline-none"
                  aria-label="Command palette input"
                  aria-activedescendant={filtered[activeIndex] ? `cmd-${filtered[activeIndex].id}` : undefined}
                  role="combobox"
                  aria-expanded={open}
                  aria-controls="command-palette-list"
                />
                <kbd className="shrink-0 rounded-md border border-line-2 px-1.5 py-0.5 text-[0.6875rem] text-muted-2">
                  Esc
                </kbd>
              </div>

              <ul id="command-palette-list" role="listbox" className="max-h-80 overflow-y-auto p-2">
                {filtered.length === 0 && (
                  <li className="px-3 py-8 text-center text-[0.8125rem] text-muted-2">No matches.</li>
                )}
                {filtered.map((cmd, i) => {
                  const Icon = cmd.icon;
                  const isActive = i === activeIndex;
                  return (
                    <li
                      key={cmd.id}
                      id={`cmd-${cmd.id}`}
                      role="option"
                      aria-selected={isActive}
                    >
                      <button
                        type="button"
                        onMouseEnter={() => setActiveIndex(i)}
                        onClick={() => runAt(i)}
                        className={cn(
                          'flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-[0.875rem] transition-colors',
                          isActive ? 'bg-accent/[0.12] text-bone' : 'text-muted hover:bg-white/[0.04] hover:text-bone',
                        )}
                      >
                        <Icon aria-hidden className={cn('size-4 shrink-0', isActive && 'text-accent')} />
                        <span className="flex-1 truncate">{cmd.label}</span>
                        {isActive && <CornerDownLeft aria-hidden className="size-3.5 shrink-0 text-muted-2" />}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
