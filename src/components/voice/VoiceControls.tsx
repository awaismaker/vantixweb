'use client';

import { PhoneOff, Volume2, VolumeX } from 'lucide-react';
import type { VoiceCallState } from '@/server/voice/types/state';
import { MicrophoneButton } from './MicrophoneButton';
import { cn } from '@/lib/utils';

const secondaryButton =
  'grid size-11 shrink-0 place-items-center rounded-full border border-line text-muted transition-colors duration-200 hover:border-line-2 hover:bg-white/[0.04] hover:text-bone disabled:pointer-events-none disabled:opacity-40';

/**
 * The control row: mute toggle, the primary microphone button, end call.
 * Three distinct controls, matching the sprint brief's "Mute button...
 * Microphone button... End Call" - not the same control shown twice.
 */
export function VoiceControls({
  state,
  muted,
  onToggleMicrophone,
  onToggleMute,
  onEndCall,
}: {
  state: VoiceCallState;
  muted: boolean;
  onToggleMicrophone: () => void;
  onToggleMute: () => void;
  onEndCall: () => void;
}) {
  const isIdle = state === 'idle' || state === 'disconnected' || state === 'error';
  const isEnding = state === 'ending';
  const isBusyConnecting = state === 'connecting' || state === 'reconnecting' || isEnding;
  const isLive = !isIdle;

  return (
    <div className="flex items-center justify-center gap-4">
      <button
        type="button"
        onClick={onToggleMute}
        disabled={!isLive || isEnding}
        aria-label={muted ? 'Unmute microphone' : 'Mute microphone'}
        aria-pressed={muted}
        className={secondaryButton}
      >
        {muted ? <VolumeX aria-hidden className="size-4.5" /> : <Volume2 aria-hidden className="size-4.5" />}
      </button>

      <MicrophoneButton
        muted={muted && isLive}
        isBusy={isBusyConnecting}
        onClick={onToggleMicrophone}
        label={isIdle ? 'Start call' : muted ? 'Unmute microphone' : 'Mute microphone'}
      />

      <button
        type="button"
        onClick={onEndCall}
        disabled={isIdle || isEnding}
        aria-label="End call"
        className={cn(secondaryButton, 'border-red-400/25 text-red-300 hover:border-red-400/45 hover:bg-red-400/[0.1] hover:text-red-200')}
      >
        <PhoneOff aria-hidden className="size-4.5" />
      </button>
    </div>
  );
}
