'use client';

import { motion, useReducedMotion } from 'framer-motion';

/** The three-dot "thinking" indicator, shown while the assistant is composing a response. */
export function TypingIndicator() {
  const prefersReducedMotion = useReducedMotion();

  return (
    <div className="flex items-center gap-1" role="status" aria-label="The assistant is thinking">
      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          className="size-1.5 rounded-full bg-accent"
          animate={prefersReducedMotion ? { opacity: [0.4, 1, 0.4] } : { y: [0, -4, 0], opacity: [0.4, 1, 0.4] }}
          transition={{ duration: 1, repeat: Infinity, ease: 'easeInOut', delay: i * 0.15 }}
        />
      ))}
    </div>
  );
}
