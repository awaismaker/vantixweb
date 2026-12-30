'use client';

import { useId, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Plus } from 'lucide-react';
import { cn } from '@/lib/utils';

export type AccordionItem = { question: string; answer: string };

/**
 * Accessible single-open accordion. Buttons carry aria-expanded/aria-controls,
 * panels are keyboard reachable, and the height transition is skipped for
 * visitors who prefer reduced motion.
 */
export function Accordion({ items, className }: { items: AccordionItem[]; className?: string }) {
  const [open, setOpen] = useState<number | null>(0);
  const baseId = useId();
  const reduce = useReducedMotion();

  return (
    <div
      className={cn(
        'overflow-hidden rounded-[1.5rem] border border-line divide-y divide-line',
        'bg-[linear-gradient(to_bottom,rgba(255,255,255,0.022),rgba(255,255,255,0.006))]',
        className,
      )}
    >
      {items.map((item, i) => {
        const isOpen = open === i;
        const panelId = `${baseId}-panel-${i}`;
        const buttonId = `${baseId}-button-${i}`;

        return (
          <div
            key={item.question}
            className={cn(
              'group relative px-4 transition-colors duration-500 sm:px-6',
              isOpen ? 'bg-white/[0.022]' : 'hover:bg-white/[0.014]',
            )}
          >
            {/* Accent marker on the open row — a clear, quiet "you are here". */}
            <span
              aria-hidden
              className={cn(
                'absolute left-0 top-0 h-full w-px origin-top bg-accent transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]',
                isOpen ? 'scale-y-100' : 'scale-y-0',
              )}
            />
            <h3>
              <button
                id={buttonId}
                type="button"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => setOpen(isOpen ? null : i)}
                className="flex w-full items-start gap-5 py-7 text-left sm:gap-7"
              >
                <span
                  aria-hidden
                  className={cn(
                    'mt-1 shrink-0 font-mono text-[0.6875rem] tracking-[0.16em] transition-colors duration-300 tnum',
                    isOpen ? 'text-accent' : 'text-muted-2',
                  )}
                >
                  {String(i + 1).padStart(2, '0')}
                </span>
                <span
                  className={cn(
                    'flex-1 font-display text-[1.0625rem] font-medium leading-[1.35] tracking-[-0.025em] transition-colors duration-300 sm:text-[1.1875rem]',
                    isOpen ? 'text-accent' : 'text-bone group-hover:text-accent',
                  )}
                >
                  {item.question}
                </span>
                <span
                  aria-hidden
                  className={cn(
                    'mt-0.5 grid size-8 shrink-0 place-items-center rounded-full border transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]',
                    isOpen
                      ? 'rotate-45 border-accent/50 bg-accent/12 text-accent'
                      : 'border-line text-muted group-hover:border-line-2 group-hover:text-bone',
                  )}
                >
                  <Plus className="size-4" />
                </span>
              </button>
            </h3>

            <AnimatePresence initial={false}>
              {isOpen && (
                <motion.div
                  id={panelId}
                  role="region"
                  aria-labelledby={buttonId}
                  key="panel"
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{
                    duration: reduce ? 0 : 0.5,
                    ease: [0.16, 1, 0.3, 1],
                    opacity: { duration: reduce ? 0 : 0.3 },
                  }}
                  className="overflow-hidden"
                >
                  {/* Answer is indented to align with the question text, not the
                      number — the eye follows one left edge down the list. */}
                  <p className="max-w-2xl pb-8 pl-[2.375rem] pr-12 text-[1rem] leading-[1.72] text-muted sm:pl-[3.125rem]">
                    {item.answer}
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}
