'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Menu, X } from 'lucide-react';
import { nav, socials } from '@/lib/site';
import { cn } from '@/lib/utils';
import { Logo } from '@/components/ui/Logo';
import { Container } from '@/components/ui/Container';
import { OrderTracker } from '@/components/orders/OrderTracker';

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const reduce = useReducedMotion();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Close the drawer on route change, and lock the page behind it.
  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-6 focus:top-6 focus:z-100 focus:rounded-full focus:bg-accent focus:px-5 focus:py-2.5 focus:text-sm focus:font-medium focus:text-ink"
      >
        Skip to content
      </a>

      <header
        className={cn(
          'fixed inset-x-0 top-0 z-90 transition-[background-color,backdrop-filter,border-color,padding] duration-700 ease-[cubic-bezier(0.16,1,0.3,1)]',
          scrolled
            ? 'border-b border-line bg-ink/70 py-2.5 shadow-[0_1px_0_0_rgba(255,255,255,0.05)_inset,0_18px_40px_-24px_rgba(0,0,0,0.9)] backdrop-blur-2xl backdrop-saturate-150'
            : 'border-b border-transparent py-5',
        )}
      >
        <Container className="flex items-center justify-between gap-3 sm:gap-8">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3.5">
            <Logo />
            <OrderTracker />
          </div>

          <nav aria-label="Primary" className="hidden lg:block">
            <ul className="flex items-center gap-1">
              {nav.map((item) => {
                const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={active ? 'page' : undefined}
                      className={cn(
                        'relative inline-flex h-9 items-center gap-2 rounded-full px-4 text-[0.9375rem] transition-colors duration-300',
                        active
                          ? 'bg-white/[0.055] text-bone shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08)]'
                          : 'text-muted hover:bg-white/[0.03] hover:text-bone',
                      )}
                    >
                      {active && (
                        <span
                          aria-hidden
                          className="size-1 rounded-full bg-accent shadow-[0_0_8px_1px_rgba(254,119,67,0.8)]"
                        />
                      )}
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="flex items-center gap-3">
            <Link
              href="/start-project"
              className="hidden sm:inline-flex items-center justify-center font-medium bg-accent hover:bg-accent/90 text-ink px-5 py-2.5 rounded-full transition-colors text-sm shadow-sm"
            >
              Start Your Project
            </Link>
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-expanded={open}
              aria-controls="mobile-menu"
              aria-label={open ? 'Close menu' : 'Open menu'}
              className="grid size-10 shrink-0 place-items-center rounded-full border border-line text-bone transition-colors hover:border-line-2 lg:hidden"
            >
              {open ? <X className="size-5" /> : <Menu className="size-5" />}
            </button>
          </div>
        </Container>
      </header>

      <AnimatePresence>
        {open && (
          <motion.div
            id="mobile-menu"
            key="drawer"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduce ? 0 : 0.35 }}
            className="fixed inset-0 z-89 bg-ink/96 backdrop-blur-2xl lg:hidden"
          >
            <Container className="flex h-full flex-col pb-12 pt-28">
              <ul className="flex flex-col">
                {nav.map((item, i) => (
                  <motion.li
                    key={item.href}
                    initial={{ opacity: 0, y: reduce ? 0 : 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: reduce ? 0 : 0.05 + i * 0.05, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                    className="border-b border-line"
                  >
                    <Link
                      href={item.href}
                      className="block py-5 font-display text-3xl font-medium tracking-[-0.035em] text-bone"
                    >
                      {item.label}
                    </Link>
                  </motion.li>
                ))}
              </ul>

              <div className="mt-10">
                <Link
                  href="/start-project"
                  onClick={() => setOpen(false)}
                  className="flex items-center justify-center w-full py-4 bg-accent hover:bg-accent/90 text-ink font-medium rounded-full text-center shadow-md transition-colors"
                >
                  Start Your Project
                </Link>
              </div>

              <ul className="mt-auto flex flex-wrap gap-x-6 gap-y-2 pt-10 text-sm text-muted">
                {socials.map((s) => (
                  <li key={s.label}>
                    <a href={s.href} target="_blank" rel="noopener noreferrer" className="hover:text-accent">
                      {s.label}
                    </a>
                  </li>
                ))}
              </ul>
            </Container>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}