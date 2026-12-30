'use client';

import { Mic, MicOff, Loader2 } from 'lucide-react';
import { motion, useReducedMotion } from 'framer-motion';
import { cn } from '@/lib/utils';

/**
 * The primary, large circular control. Idle/disconnected: starts the call.
 * Live: toggles mute directly (the separate mute button in VoiceControls
 * exists for a visitor who'd rather not touch the main control mid-call,
 * not as a duplicate of this one - both call the same handler).
 */
export function MicrophoneButton({
  muted,
  isBusy,
  disabled,
  onClick,
  label,
}: {
  muted: boolean;
  /** True while connecting - shows a spinner instead of the mic icon. */
  isBusy?: boolean;
  disabled?: boolean;
  onClick: () => void;
  label: string;
}) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <motion.button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      aria-pressed={muted}
      whileTap={prefersReducedMotion || disabled ? undefined : { scale: 0.94 }}
      className={cn(
        'grid size-16 shrink-0 place-items-center rounded-full border transition-colors duration-300',
        muted
          ? 'border-line-2 bg-white/[0.06] text-muted hover:bg-white/[0.09]'
          : 'border-accent/30 bg-[linear-gradient(180deg,#ff9764_0%,#fe7743_46%,#ee6531_100%)] text-ink shadow-btn hover:shadow-btn-hover',
        disabled && 'pointer-events-none opacity-50',
      )}
    >
      {isBusy ? (
        <Loader2 aria-hidden className="size-6 animate-spin" />
      ) : muted ? (
        <MicOff aria-hidden className="size-6" />
      ) : (
        <Mic aria-hidden className="size-6" />
      )}
    </motion.button>
  );
}
