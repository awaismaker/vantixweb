import type { VoiceCallState } from './state';
import type { VoiceSpeaker } from './transcript';

/**
 * The contract a real voice provider must satisfy. Sprint 5.1 defined this
 * speculatively, before knowing exactly what a real implementation would
 * need; Sprint 5.2 - implementing `OpenAIRealtimeProvider` in
 * src/lib/voice/openai-realtime-provider.ts - refined it in three small,
 * additive ways rather than a redesign:
 *
 *  1. `connect` takes a `localStream` rather than acquiring its own -
 *     useVoiceAudio already owns the microphone (permission, mute, volume
 *     meter); a provider requesting a second stream would mean two live
 *     mic handles and two permission prompts for one call.
 *  2. `onTranscript` now says *who* said it - Sprint 5.1's mock never
 *     needed to distinguish, because nothing produced a visitor transcript.
 *     OpenAI's Realtime API does, from the moment a call connects.
 *  3. `getRemoteStream`/`onConnectionQualityChange` are new - neither
 *     concept existed until there was a real remote audio track and a real
 *     network link to have quality.
 *
 * `MockVoiceProvider` (Sprint 5.1) is updated to the same interface so it
 * keeps compiling and remains useful for local testing without an OpenAI
 * key configured.
 */
export interface VoiceTranscriptEvent {
  speaker: VoiceSpeaker;
  text: string;
  isFinal: boolean;
}

export type VoiceConnectionQuality = 'good' | 'fair' | 'poor' | 'unknown';

export interface VoiceProviderEvents {
  onStateChange?: (state: VoiceCallState) => void;
  onTranscript?: (event: VoiceTranscriptEvent) => void;
  onError?: (error: Error) => void;
  onConnectionQualityChange?: (quality: VoiceConnectionQuality) => void;
}

export interface VoiceProviderConnectOptions {
  sessionId: string;
  /** The visitor's live microphone track, owned by the caller (see useVoiceAudio) - the provider attaches it, it does not request it. */
  localStream: MediaStream;
  events: VoiceProviderEvents;
}

export interface VoiceProvider {
  /** Establish a connection for the given session. Resolves once ready to listen. */
  connect(options: VoiceProviderConnectOptions): Promise<void>;
  /** Tear down the connection. Idempotent - safe to call on an already-closed provider. */
  disconnect(): Promise<void>;
  /** Mute/unmute without tearing down the connection. */
  setMuted(muted: boolean): void;
  /** The provider's own view of the call state, independent of the UI's local state machine. */
  getState(): VoiceCallState;
  /** The assistant's audio track once connected, for the caller to attach to an `<audio>` element - null before `connect()` resolves. */
  getRemoteStream(): MediaStream | null;
}
