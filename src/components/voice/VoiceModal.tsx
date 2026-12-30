'use client';

import { useEffect, useRef } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { CheckCircle2, X } from 'lucide-react';
import type { VoiceCallState } from '@/server/voice/types/state';
import type { VoiceTranscriptEntry } from '@/server/voice/types/transcript';
import type { VoiceReportRecord } from '@/server/voice/types/report';
import type { VoiceConnectionQuality } from '@/server/voice/types/provider';
import { useFocusTrap } from '@/hooks/useFocusTrap';
import { VoiceAvatar } from './VoiceAvatar';
import { AudioVisualizer } from './AudioVisualizer';
import { VolumeMeter } from './VolumeMeter';
import { CallStatus } from './CallStatus';
import { CallTimer } from './CallTimer';
import { ConnectionStatus } from './ConnectionStatus';
import { VoiceControls } from './VoiceControls';
import { TypingIndicator } from './TypingIndicator';
import { TranscriptBubble } from './TranscriptBubble';
import { ACTIVE_VOICE_STATES } from '@/server/voice/types/state';

/**
 * The post-call screen - shown once `state` reaches `completed` (see
 * VoiceWidget's `endCall`). Deliberately its own small layout rather than
 * reusing the avatar/controls chrome: the call is over, there is nothing
 * left to listen to or control, so showing a muted mic button here would be
 * a control that does nothing.
 */
function CompletedScreen({ report, onClose }: { report: VoiceReportRecord | null; onClose: () => void }) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <motion.div
      initial={prefersReducedMotion ? undefined : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
      className="flex flex-col items-center gap-5 text-center"
    >
      <span className="grid size-14 place-items-center rounded-full border border-accent/30 bg-[linear-gradient(160deg,rgba(254,119,67,0.22),rgba(254,119,67,0.04))]">
        <CheckCircle2 aria-hidden className="size-7 text-accent" />
      </span>

      <div>
        <h2 className="font-display text-[1.25rem] font-semibold tracking-[-0.02em] text-bone">Thanks for speaking with Vantage.</h2>
        <p className="mt-1.5 text-[0.875rem] leading-relaxed text-muted">Your conversation has been summarized.</p>
      </div>

      <div className="w-full rounded-2xl border border-line bg-white/[0.03] p-4 text-left">
        <p className="text-[0.8125rem] leading-relaxed text-bone/90">
          {report?.summary ?? 'Our team will review your conversation and follow up with you soon.'}
        </p>
      </div>

      <button
        type="button"
        onClick={onClose}
        className="w-full rounded-full border border-accent/30 bg-[linear-gradient(180deg,#ff9764_0%,#fe7743_46%,#ee6531_100%)] px-5 py-3 text-[0.875rem] font-medium text-ink shadow-btn transition-shadow duration-300 hover:shadow-btn-hover"
      >
        Close
      </button>
    </motion.div>
  );
}

/**
 * The premium floating call panel - glassmorphism, dark, one accent
 * colour, rounded corners, soft shadows. Composes every other voice/
 * component; VoiceWidget owns *when* this renders (it is lazy-loaded, see
 * VoiceWidget.tsx), this owns *what's inside it*.
 */
export function VoiceModal({
  open,
  state,
  volume,
  muted,
  startedAt,
  micError,
  transcript,
  report,
  networkQuality = 'unknown',
  onToggleMicrophone,
  onToggleMute,
  onEndCall,
  onClose,
}: {
  open: boolean;
  state: VoiceCallState;
  volume: number;
  muted: boolean;
  startedAt: Date | null;
  micError?: string | null;
  transcript: VoiceTranscriptEntry[];
  report?: VoiceReportRecord | null;
  networkQuality?: VoiceConnectionQuality;
  onToggleMicrophone: () => void;
  onToggleMute: () => void;
  onEndCall: () => void;
  onClose: () => void;
}) {
  const prefersReducedMotion = useReducedMotion();
  const containerRef = useFocusTrap(open);
  const isLive = ACTIVE_VOICE_STATES.includes(state);
  const lastTranscript = transcript.at(-1) ?? null;
  const transcriptEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth', block: 'end' });
  }, [transcript.length, lastTranscript?.text, prefersReducedMotion]);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', onKeyDown);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[200] flex items-center justify-center px-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: prefersReducedMotion ? 0 : 0.2 }}
        >
          <button aria-label="Close voice assistant" onClick={onClose} className="absolute inset-0 bg-ink/75 backdrop-blur-md" />

          <motion.div
            ref={containerRef}
            role="dialog"
            aria-modal="true"
            aria-label="Vantage voice assistant"
            tabIndex={-1}
            initial={prefersReducedMotion ? undefined : { opacity: 0, scale: 0.94, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
            className={[
              'glass edge-light relative w-full max-w-sm overflow-hidden rounded-[1.75rem] p-6 shadow-card sm:p-8',
            ].join(' ')}
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="absolute right-4 top-4 grid size-8 place-items-center rounded-full text-muted-2 transition-colors hover:bg-white/[0.06] hover:text-bone"
            >
              <X aria-hidden className="size-4" />
            </button>

            {state === 'completed' ? (
              <CompletedScreen report={report ?? null} onClose={onClose} />
            ) : (
            <div className="flex flex-col items-center gap-6">
              <ConnectionStatus state={state} muted={muted} networkQuality={networkQuality} />

              <VoiceAvatar state={state} volume={volume} />

              <CallStatus
                state={state}
                caption={
                  micError
                    ? micError
                    : lastTranscript
                      ? lastTranscript.text
                      : undefined
                }
              />

              {state === 'thinking' && <TypingIndicator />}

              {transcript.length > 0 && (
                <div className="max-h-48 w-full space-y-2 overflow-y-auto rounded-2xl border border-line bg-white/[0.02] p-3">
                  {transcript.map((entry) => (
                    <TranscriptBubble key={entry.id} speaker={entry.speaker} text={entry.text} />
                  ))}
                  <div ref={transcriptEndRef} />
                </div>
              )}

              <AudioVisualizer active={isLive} volume={volume} />

              {isLive && <VolumeMeter level={volume} className="max-w-[10rem]" />}

              <div className="flex items-center gap-2 text-[0.8125rem] text-muted-2">
                <CallTimer startedAt={startedAt} active={isLive} />
              </div>

              <VoiceControls
                state={state}
                muted={muted}
                onToggleMicrophone={onToggleMicrophone}
                onToggleMute={onToggleMute}
                onEndCall={onEndCall}
              />
            </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
