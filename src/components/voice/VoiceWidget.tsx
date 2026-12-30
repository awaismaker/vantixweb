'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { motion } from 'framer-motion';
import { Phone } from 'lucide-react';
import { useVoiceCallState } from '@/hooks/useVoiceCallState';
import { useVoiceAudio } from '@/hooks/useVoiceAudio';
import { getOrCreateVisitorId } from '@/lib/voice/visitor';
import { checkVoiceCallSupport } from '@/lib/voice/webrtc';
import { OpenAIRealtimeProvider } from '@/lib/voice/openai-realtime-provider';
import { LiveKitGeminiProvider } from '@/lib/voice/livekit-gemini-provider';
import { ACTIVE_VOICE_STATES } from '@/server/voice/types/state';
import type { VoiceProvider, VoiceConnectionQuality } from '@/server/voice/types/provider';
import type { VoiceCallSource } from '@/server/voice/types/session';
import type { VoiceTranscriptEntry, VoiceSpeaker } from '@/server/voice/types/transcript';
import type { VoiceReportRecord } from '@/server/voice/types/report';

export type VoiceProviderKind = 'openai' | 'livekit-gemini';

/**
 * TEMP DIAGNOSTIC (investigating: call connects, mic is live, but no AI
 * voice is ever heard). Traces whether a remote audio track that the
 * provider received is actually handed to the `<audio>` element and played.
 * See the matching `diag` in livekit-gemini-provider.ts for whether the
 * track was received in the first place. Remove once root cause is
 * confirmed and fixed.
 */
function diag(step: string, context?: Record<string, unknown>): void {
  console.log(`[voice-diag][widget] ${step}`, context ?? '');
}

/**
 * Picks the concrete `VoiceProvider` for a call. Both implementations ship
 * at once (OpenAIRealtimeProvider is never deleted) - this is the one line
 * that decides which a visitor's call actually goes through, driven by
 * VOICE_CONFIG.PROVIDER (src/server/voice/config/voice.config.ts), passed
 * down as the `provider` prop the same way `enabled` already is.
 */
function createVoiceProvider(kind: VoiceProviderKind, callSource: VoiceCallSource): VoiceProvider {
  return kind === 'livekit-gemini' ? new LiveKitGeminiProvider(callSource) : new OpenAIRealtimeProvider(callSource);
}

/**
 * The modal is loaded on first interaction, not on page load - `hasOpened`
 * gates when it first mounts, `open` (passed straight through) drives its
 * own AnimatePresence afterward.
 */
const VoiceModal = dynamic(() => import('./VoiceModal').then((mod) => mod.VoiceModal), { ssr: false });

/**
 * The floating trigger - "Call Our Team" - and the full call lifecycle:
 * creates a VoiceSession row (Sprint 5.1), requests microphone access, and
 * hands both to a real `VoiceProvider` (Sprint 5.2/5.3) - either
 * `OpenAIRealtimeProvider` (direct WebRTC to OpenAI's Realtime API) or
 * `LiveKitGeminiProvider` (LiveKit room -> the Gemini Live agent in
 * agent/), picked by the `provider` prop. Every transcript line the
 * provider reports is persisted to VoiceTranscript as it arrives, not
 * batched until the call ends.
 *
 * Mounted once in src/app/(marketing)/layout.tsx - unchanged from Sprint
 * 5.1's reasoning for why a shared floating widget, not a per-page button.
 */
export function VoiceWidget({
  enabled = true,
  callSource = 'HOMEPAGE',
  provider = 'openai',
}: {
  enabled?: boolean;
  callSource?: VoiceCallSource;
  provider?: VoiceProviderKind;
}) {
  const [open, setOpen] = useState(false);
  const [hasOpened, setHasOpened] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [startedAt, setStartedAt] = useState<Date | null>(null);
  const [callError, setCallError] = useState<string | null>(null);
  const [networkQuality, setNetworkQuality] = useState<VoiceConnectionQuality>('unknown');
  const [transcript, setTranscript] = useState<VoiceTranscriptEntry[]>([]);
  const [report, setReport] = useState<VoiceReportRecord | null>(null);

  const { state, send, applyProviderState } = useVoiceCallState();
  const audio = useVoiceAudio();

  const providerRef = useRef<VoiceProvider | null>(null);
  const sessionIdRef = useRef<string | null>(null);
  const remoteAudioRef = useRef<HTMLAudioElement | null>(null);
  const transcriptOrderRef = useRef(0);
  /** Index into `transcript` of the assistant bubble currently streaming in (see the onTranscript handler below) - null when nothing is mid-stream. */
  const streamingAssistantIndexRef = useRef<number | null>(null);

  // Kept in sync so callbacks created once (the provider's event handlers)
  // always see the current session id without re-subscribing.
  useEffect(() => {
    sessionIdRef.current = sessionId;
  }, [sessionId]);

  const attachRemoteAudio = useCallback(() => {
    const stream = providerRef.current?.getRemoteStream();
    const el = remoteAudioRef.current;
    diag('attachRemoteAudio called', {
      hasStream: Boolean(stream),
      audioTracks: stream?.getAudioTracks().map((track) => ({ id: track.id, readyState: track.readyState, enabled: track.enabled, muted: track.muted })) ?? [],
      hasElement: Boolean(el),
      alreadyAttached: Boolean(stream && el && el.srcObject === stream),
    });
    if (stream && el && el.srcObject !== stream) {
      el.srcObject = stream;
      diag('audio element srcObject set - calling play()', { elementVolume: el.volume, elementMuted: el.muted, elementPaused: el.paused });
      void el
        .play()
        .then(() => {
          diag('audio element play() resolved - should be audible now', {
            elementVolume: el.volume,
            elementMuted: el.muted,
            elementPaused: el.paused,
            trackStates: stream.getAudioTracks().map((track) => ({ id: track.id, readyState: track.readyState, enabled: track.enabled, muted: track.muted })),
          });
        })
        .catch((error: unknown) => {
          // Autoplay can be blocked until a user gesture - the "start call"
          // tap that got us here almost always counts, but if a browser
          // still refuses, the visitor can tap again; nothing to surface as
          // an error over.
          diag('audio element play() REJECTED', {
            name: error instanceof Error ? error.name : undefined,
            message: error instanceof Error ? error.message : String(error),
            elementVolume: el.volume,
            elementMuted: el.muted,
          });
        });
    }
  }, []);

  const persistTranscript = useCallback((sessionIdForEntry: string, speaker: VoiceSpeaker, text: string) => {
    fetch('/api/voice/transcript', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionId: sessionIdForEntry, speaker, text }),
    }).catch(() => {
      // Best-effort, same trade every other analytics/transcript write in
      // this codebase makes: losing one line must never interrupt the call.
    });
  }, []);

  /**
   * Appends a new transcript bubble, or - for the assistant's streaming
   * deltas, which arrive as a growing cumulative string rather than a diff
   * - updates the one already in progress. `streamingAssistantIndexRef`
   * tracks that in-progress bubble's position; it is cleared the moment
   * the assistant's turn finishes so the next delta starts a fresh bubble.
   */
  const recordTranscriptEvent = useCallback((sessionIdForEntry: string, event: { speaker: VoiceSpeaker; text: string; isFinal: boolean }) => {
    setTranscript((prev) => {
      const streamingIndex = streamingAssistantIndexRef.current;
      if (event.speaker === 'ASSISTANT' && streamingIndex !== null) {
        const next = prev.slice();
        next[streamingIndex] = { ...next[streamingIndex], text: event.text };
        if (event.isFinal) streamingAssistantIndexRef.current = null;
        return next;
      }

      const entry: VoiceTranscriptEntry = {
        id: `local-${transcriptOrderRef.current++}`,
        sessionId: sessionIdForEntry,
        speaker: event.speaker,
        text: event.text,
        confidence: null,
        order: transcriptOrderRef.current,
        timestamp: new Date().toISOString(),
      };

      if (event.speaker === 'ASSISTANT' && !event.isFinal) {
        streamingAssistantIndexRef.current = prev.length;
      }

      return [...prev, entry];
    });

    if (event.isFinal && event.text.trim()) {
      persistTranscript(sessionIdForEntry, event.speaker, event.text.trim());
    }
  }, [persistTranscript]);

  const openWidget = useCallback(() => {
    setHasOpened(true);
    setOpen(true);
  }, []);

  const endSession = useCallback(async (status: 'COMPLETED' | 'ABANDONED' | 'ERROR') => {
    const id = sessionIdRef.current;
    if (!id) return;
    try {
      await fetch('/api/voice/end', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId: id, status }),
      });
    } catch {
      // The call is ending regardless.
    }
  }, []);

  /**
   * Everything from here down runs inside one try/catch/finally so that a
   * failure at ANY step - session creation, mic permission, the provider's
   * connect() - is guaranteed to release whatever was already acquired: the
   * finally block never skips cleanup based on which step failed, only on
   * whether the call actually reached a live connection (`connected`).
   */
  const startCall = useCallback(async () => {
    setCallError(null);
    setTranscript([]);
    setReport(null);
    streamingAssistantIndexRef.current = null;
    transcriptOrderRef.current = 0;

    const support = checkVoiceCallSupport();
    if (!support.supported) {
      setCallError(support.reason);
      send('ERROR');
      return;
    }

    send('CONNECT');

    let currentSessionId: string | null = null;
    let connected = false;

    try {
      const res = await fetch('/api/voice/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ callSource, visitorId: getOrCreateVisitorId() }),
      });
      if (!res.ok) throw new Error('We couldn’t start the call. Please try again in a moment.');
      const { session } = (await res.json()) as { session: { id: string; startedAt: string } };
      currentSessionId = session.id;
      setSessionId(session.id);
      setStartedAt(new Date(session.startedAt));

      const stream = await audio.start();
      if (!stream) {
        // TEMP DIAGNOSTIC: this is the exact line that converts ANY
        // audio.start() failure into the generic "denied" message shown in
        // the UI, regardless of the real underlying getUserMedia error. See
        // console output tagged [voice-diag] from audio.ts/useVoiceAudio.ts
        // above this line for the actual cause.
        console.log('[voice-diag][VoiceWidget.startCall] audio.start() returned null - about to throw the hardcoded "Microphone access was denied" message here (src/components/voice/VoiceWidget.tsx), NOT the real error');
        throw new Error('Microphone access was denied. Allow microphone access and try again.');
      }

      const sessionIdForCall: string = currentSessionId;
      const providerInstance = createVoiceProvider(provider, callSource);
      providerRef.current = providerInstance;

      await providerInstance.connect({
        sessionId: sessionIdForCall,
        localStream: stream,
        events: {
          onStateChange: (nextState) => {
            applyProviderState(nextState);
            attachRemoteAudio();
          },
          onTranscript: (entry) => {
            recordTranscriptEvent(sessionIdForCall, entry);
          },
          onError: (error) => {
            setCallError(error.message);
          },
          onConnectionQualityChange: setNetworkQuality,
        },
      });
      connected = true;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Could not start the voice connection.';
      setCallError(message);
      send('ERROR');
    } finally {
      if (!connected) {
        if (providerRef.current) {
          await providerRef.current.disconnect().catch(() => {});
          providerRef.current = null;
        }
        audio.stop();
        if (currentSessionId) await endSession('ERROR');
      }
    }
  }, [callSource, provider, send, audio, applyProviderState, attachRemoteAudio, recordTranscriptEvent, endSession]);

  const toggleMicrophone = useCallback(() => {
    if (state === 'idle' || state === 'disconnected' || state === 'error' || state === 'completed') {
      void startCall();
      return;
    }
    const next = !audio.muted;
    audio.toggleMute(next);
    providerRef.current?.setMuted(next);
  }, [state, startCall, audio]);

  const toggleMute = useCallback(() => {
    const next = !audio.muted;
    audio.toggleMute(next);
    providerRef.current?.setMuted(next);
  }, [audio]);

  /**
   * Ends the call: tears down the connection immediately, then - only if
   * the call was actually live, not already idle/errored - saves the
   * session as completed and generates the AI report before moving to the
   * `completed` state. `state`/`send`/etc are all captured in `stateRef`-
   * free closures here because this needs to read the state at the moment
   * it is CALLED, not the state from whenever this callback was created;
   * see startCall's `state` dependency for the same reasoning.
   */
  const endCall = useCallback(async () => {
    const id = sessionIdRef.current;
    const wasLive = ACTIVE_VOICE_STATES.includes(state);

    // Awaited, not fire-and-forget: the provider's disconnect() reports its
    // own 'disconnected' state via onStateChange, which - if left running in
    // the background - can land after `send('END')` below and clobber the
    // 'ending' state, leaving the widget stuck on "Disconnected" instead of
    // reaching the completed/report screen (confirmed live: the reducer
    // logged "ignored illegal transition: disconnected -> completed").
    // Awaiting first means that dispatch always settles before END/COMPLETE.
    await providerRef.current?.disconnect();
    providerRef.current = null;
    audio.stop();
    setNetworkQuality('unknown');

    if (!wasLive || !id) {
      send('DISCONNECT');
      return;
    }

    send('END');
    await endSession('COMPLETED');

    try {
      const res = await fetch('/api/voice/report/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId: id }),
      });
      if (res.ok) {
        const { report: generatedReport } = (await res.json()) as { report: VoiceReportRecord };
        setReport(generatedReport);
      }
    } catch {
      // Best-effort - the completed screen falls back to a generic
      // thank-you line when no report comes back.
    }

    send('COMPLETE');
  }, [state, audio, send, endSession]);

  const closeModal = useCallback(() => {
    if (ACTIVE_VOICE_STATES.includes(state)) {
      void endCall();
    } else {
      send('RESET');
    }
    setSessionId(null);
    setStartedAt(null);
    setOpen(false);
  }, [state, endCall, send]);

  // Release the microphone and close any open connection if the widget
  // unmounts mid-call (navigating away, for instance) - belt-and-suspenders
  // alongside useVoiceAudio's own unmount cleanup.
  useEffect(() => {
    return () => {
      void providerRef.current?.disconnect();
    };
  }, []);

  if (!enabled) return null;

  return (
    <>
      <motion.button
        type="button"
        onClick={openWidget}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label="Call our team — open the voice assistant"
        className="fixed bottom-6 right-6 z-[190] inline-flex items-center gap-2.5 rounded-full border border-accent/25 bg-[linear-gradient(180deg,#ff9764_0%,#fe7743_46%,#ee6531_100%)] px-5 py-3.5 text-[0.875rem] font-medium text-ink shadow-btn transition-shadow duration-300 hover:shadow-btn-hover sm:bottom-8 sm:right-8"
        whileHover={{ y: -2 }}
        whileTap={{ scale: 0.97 }}
      >
        <Phone aria-hidden className="size-4" />
        <span className="hidden sm:inline">Call Our Team</span>
      </motion.button>

      {/* Hidden - the visible surface is VoiceAvatar/AudioVisualizer, this element only plays the assistant's voice. */}
      <audio ref={remoteAudioRef} autoPlay className="hidden" />

      {hasOpened && (
        <VoiceModal
          open={open}
          state={state}
          volume={audio.volume}
          muted={audio.muted}
          startedAt={startedAt}
          micError={callError}
          transcript={transcript}
          report={report}
          networkQuality={networkQuality}
          onToggleMicrophone={toggleMicrophone}
          onToggleMute={toggleMute}
          onEndCall={() => void endCall()}
          onClose={closeModal}
        />
      )}
    </>
  );
}
