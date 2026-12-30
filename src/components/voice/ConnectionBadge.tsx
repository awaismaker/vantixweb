'use client';

import { motion, useReducedMotion } from 'framer-motion';
import type { VoiceCallState } from '@/server/voice/types/state';
import { cn } from '@/lib/utils';

type BadgeTone = 'idle' | 'connecting' | 'live' | 'warning' | 'error';

const TONE_BY_STATE: Record<VoiceCallState, BadgeTone> = {
  idle: 'idle',
  connecting: 'connecting',
  connected: 'live',
  listening: 'live',
  thinking: 'live',
  speaking: 'live',
  paused: 'warning',
  muted: 'warning',
  reconnecting: 'connecting',
  disconnected: 'idle',
  error: 'error',
  ending: 'connecting',
  completed: 'idle',
};

const TONE_STYLES: Record<BadgeTone, string> = {
  idle: 'border-line bg-white/[0.04] text-muted',
  connecting: 'border-accent/25 bg-accent/[0.1] text-accent',
  live: 'border-emerald-400/25 bg-emerald-400/10 text-emerald-300',
  warning: 'border-amber-400/25 bg-amber-400/10 text-amber-300',
  error: 'border-red-400/25 bg-red-400/10 text-red-300',
};

/**
 * A tiny reusable pill: a dot + a label. Used inside ConnectionStatus for
 * the modal's own header, and reusable as-is anywhere else a call's status
 * needs to be shown compactly (a future admin "active calls" view, say).
 */
export function ConnectionBadge({ state, label, className }: { state: VoiceCallState; label: string; className?: string }) {
  const tone = TONE_BY_STATE[state];
  const prefersReducedMotion = useReducedMotion();
  const pulse = (tone === 'connecting' || tone === 'live') && !prefersReducedMotion;

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[0.6875rem] font-medium',
        TONE_STYLES[tone],
        className,
      )}
    >
      <span className="relative flex size-1.5">
        {pulse && (
          <motion.span
            aria-hidden
            className="absolute inset-0 rounded-full bg-current"
            animate={{ scale: [1, 2.2], opacity: [0.6, 0] }}
            transition={{ duration: 1.6, repeat: Infinity, ease: 'easeOut' }}
          />
        )}
        <span className="relative size-1.5 rounded-full bg-current" />
      </span>
      {label}
    </span>
  );
}
