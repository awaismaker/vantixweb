import { Wifi, WifiOff, Mic, MicOff } from 'lucide-react';
import { VOICE_STATE_COPY, ACTIVE_VOICE_STATES, type VoiceCallState } from '@/server/voice/types/state';
import type { VoiceConnectionQuality } from '@/server/voice/types/provider';
import { ConnectionBadge } from './ConnectionBadge';
import { cn } from '@/lib/utils';

const QUALITY_COLOR: Record<VoiceConnectionQuality, string> = {
  good: 'text-emerald-400',
  fair: 'text-amber-400',
  poor: 'text-red-400',
  unknown: 'text-muted-2',
};

/**
 * The modal's own connection readout: the state pill (unchanged from
 * Sprint 5.1), plus - new in Sprint 5.2, now that there is a real network
 * link and a real microphone to report on - a network-quality glyph and a
 * microphone-status glyph. Both are silent (no label) when there is
 * nothing noteworthy to say; the sprint brief asks these to be shown, not
 * to compete with the primary status text for attention.
 */
export function ConnectionStatus({
  state,
  muted,
  networkQuality = 'unknown',
}: {
  state: VoiceCallState;
  muted?: boolean;
  networkQuality?: VoiceConnectionQuality;
}) {
  const isDown = state === 'disconnected' || state === 'error' || state === 'idle' || state === 'ending' || state === 'completed';
  const isLive = ACTIVE_VOICE_STATES.includes(state);
  const NetworkIcon = isDown ? WifiOff : Wifi;

  return (
    <div className="flex items-center gap-3 text-muted-2">
      <ConnectionBadge state={state} label={VOICE_STATE_COPY[state].label} />

      <span className="flex items-center gap-2">
        <NetworkIcon
          aria-label={`Network quality: ${networkQuality}`}
          className={cn('size-3.5', isDown ? 'text-muted-2' : QUALITY_COLOR[networkQuality])}
        />
        {isLive && (
          muted ? (
            <MicOff aria-label="Microphone muted" className="size-3.5 text-amber-400" />
          ) : (
            <Mic aria-label="Microphone live" className="size-3.5 text-emerald-400" />
          )
        )}
      </span>
    </div>
  );
}
