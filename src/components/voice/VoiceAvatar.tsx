'use client';

import { motion, useReducedMotion } from 'framer-motion';
import { LogoMark } from '@/components/ui/Logo';
import { ACTIVE_VOICE_STATES, type VoiceCallState } from '@/server/voice/types/state';
import { cn } from '@/lib/utils';

/**
 * The large circle at the centre of the modal - the one element every
 * reference (OpenAI, Apple, Linear...) puts front and centre. Three rings
 * breathe outward at different, deliberately non-synchronised speeds so it
 * reads as alive rather than a mechanical pulse; volume (0-1, from
 * useVoiceAudio) scales the innermost ring so it visibly responds while
 * listening, without needing a separate visualiser to prove the mic is
 * live.
 */
export function VoiceAvatar({ state, volume = 0 }: { state: VoiceCallState; volume?: number }) {
  const prefersReducedMotion = useReducedMotion();
  const isActive = ACTIVE_VOICE_STATES.includes(state);
  const isThinking = state === 'thinking';
  const scale = 1 + Math.min(volume, 1) * 0.12;

  return (
    <div className="relative grid size-32 place-items-center sm:size-36">
      {!prefersReducedMotion && isActive && (
        <>
          <motion.span
            aria-hidden
            className="absolute inset-0 rounded-full border border-accent/25"
            animate={{ scale: [1, 1.35], opacity: [0.5, 0] }}
            transition={{ duration: 2.4, repeat: Infinity, ease: 'easeOut' }}
          />
          <motion.span
            aria-hidden
            className="absolute inset-0 rounded-full border border-accent/20"
            animate={{ scale: [1, 1.6], opacity: [0.35, 0] }}
            transition={{ duration: 2.4, repeat: Infinity, ease: 'easeOut', delay: 0.6 }}
          />
        </>
      )}

      <motion.div
        aria-hidden
        animate={
          prefersReducedMotion
            ? undefined
            : isThinking
              ? { rotate: 360 }
              : { scale: isActive ? scale : 1 }
        }
        transition={
          isThinking
            ? { duration: 3, repeat: Infinity, ease: 'linear' }
            : { duration: 0.15, ease: [0.16, 1, 0.3, 1] }
        }
        className={cn(
          'grid size-24 place-items-center rounded-full sm:size-28',
          'bg-[linear-gradient(160deg,rgba(254,119,67,0.22),rgba(254,119,67,0.04))]',
          'border border-accent/25 shadow-[0_0_60px_-10px_rgba(254,119,67,0.45)]',
        )}
      >
        <span className="grid size-14 place-items-center rounded-full bg-ink-2/80 backdrop-blur-sm sm:size-16">
          <LogoMark className="size-7 sm:size-8" />
        </span>
      </motion.div>
    </div>
  );
}
