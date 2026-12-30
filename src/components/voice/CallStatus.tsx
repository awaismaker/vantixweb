'use client';

import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { VOICE_STATE_COPY, type VoiceCallState } from '@/server/voice/types/state';

/**
 * The modal's status text + subtitle area. `caption`, when present (a live
 * transcript line - see TranscriptBubble), replaces the default subtitle
 * with what's actually being said, the same way a captions track overrides
 * a video's own description text.
 */
export function CallStatus({ state, caption }: { state: VoiceCallState; caption?: string | null }) {
  const prefersReducedMotion = useReducedMotion();
  const copy = VOICE_STATE_COPY[state];

  return (
    <div className="text-center" aria-live="polite">
      {/*
       * `mode="wait"`: the outgoing label's exit animation completes before
       * the next one mounts, so there is only ever one status line in the
       * DOM. The alternative (default mode, both fade independently) turned
       * out worse under one specific condition - a backgrounded tab, where
       * the browser pauses the rAF loop Framer Motion's exit callback
       * depends on: with "wait" a stale label just sits still until the tab
       * is visible again; without it, every state change since backgrounding
       * piles up as unremoved siblings. Confirmed by hitting exactly that
       * with this project's own hidden-tab preview environment.
       */}
      <AnimatePresence mode="wait">
        <motion.h2
          key={copy.label}
          initial={prefersReducedMotion ? undefined : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={prefersReducedMotion ? undefined : { opacity: 0, y: -6 }}
          transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
          className="font-display text-[1.25rem] font-semibold tracking-[-0.02em] text-bone"
        >
          {copy.label}
        </motion.h2>
      </AnimatePresence>

      <AnimatePresence mode="wait">
        <motion.p
          key={caption ?? copy.subtitle}
          initial={prefersReducedMotion ? undefined : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={prefersReducedMotion ? undefined : { opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="mt-1.5 min-h-[1.25em] text-[0.875rem] leading-relaxed text-muted"
        >
          {caption ?? copy.subtitle}
        </motion.p>
      </AnimatePresence>
    </div>
  );
}
