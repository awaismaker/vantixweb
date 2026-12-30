import {
  ConnectionQuality,
  ConnectionState,
  Room,
  RoomEvent,
  Track,
  type LocalTrackPublication,
  type Participant,
  type RemoteParticipant,
  type RemoteTrack,
  type RemoteTrackPublication,
  type TextStreamReader,
} from 'livekit-client';
import type {
  VoiceProvider,
  VoiceProviderConnectOptions,
  VoiceProviderEvents,
  VoiceConnectionQuality,
} from '@/server/voice/types/provider';
import type { VoiceCallState } from '@/server/voice/types/state';
import type { VoiceCallSource } from '@/server/voice/types/session';
import type { VoiceSpeaker } from '@/server/voice/types/transcript';

/**
 * A real `VoiceProvider`: browser -> LiveKit room (WebRTC, LiveKit Cloud's
 * SFU) -> the separately-deployed LiveKit Agents worker (agent/) -> Gemini
 * Live. Our Next.js server is in this path exactly once, to mint a room
 * token and dispatch the agent (see /api/voice/livekit-token) - same shape
 * as OpenAIRealtimeProvider's relationship to /api/voice/realtime-token,
 * just with LiveKit's SFU and a separate agent process standing in for the
 * direct-to-OpenAI WebRTC connection.
 *
 * Every LiveKit API used below was verified against the installed
 * livekit-client@2.21.0 source (topic/attribute names, event signatures) -
 * see the PR description / chat history for exactly what was checked.
 */

const TRANSCRIPTION_TOPIC = 'lk.transcription';

/** Wire values are always strings, never real booleans - LiveKit attributes are Record<string, string>. */
const ATTRIBUTE_TRANSCRIPTION_FINAL = 'lk.transcription_final';
const ATTRIBUTE_AGENT_STATE = 'lk.agent.state';

/** The subset of @livekit/agents' server-side AgentState this provider understands. Anything else is left as the current state. */
const AGENT_STATE_TO_CALL_STATE: Record<string, VoiceCallState> = {
  initializing: 'connecting',
  idle: 'connected',
  listening: 'listening',
  thinking: 'thinking',
  speaking: 'speaking',
};

const CONNECTION_QUALITY_MAP: Record<ConnectionQuality, VoiceConnectionQuality> = {
  [ConnectionQuality.Excellent]: 'good',
  [ConnectionQuality.Good]: 'good',
  [ConnectionQuality.Poor]: 'poor',
  [ConnectionQuality.Lost]: 'poor',
  [ConnectionQuality.Unknown]: 'unknown',
};

type LiveKitTokenResponse = { url: string; token: string; roomName: string };

/**
 * TEMP DIAGNOSTIC (investigating: call connects, mic is live, but no AI
 * voice is ever heard). Traces the browser-side half of the agent's audio
 * path - local mic publish, the agent participant joining, and whether its
 * reply track is ever subscribed - so it's visible whether the browser
 * actually receives a remote audio track at all. See the matching `diag` in
 * VoiceWidget.tsx for whether a received track is actually played. Remove
 * once root cause is confirmed and fixed.
 */
function diag(step: string, context?: Record<string, unknown>): void {
  console.log(`[voice-diag][livekit] ${step}`, context ?? '');
}

/**
 * Bounds on the two network steps below (minting a token, then the WebRTC
 * handshake itself). Without this, a request that never settles - a cold
 * Next.js dev-mode compile of /api/voice/livekit-token measured at ~17s in
 * one run, or a genuine network stall - left the UI on "Connecting..."
 * indefinitely: the existing try/catch in VoiceWidget.startCall() already
 * surfaces any rejection correctly, there was just nothing to ever produce
 * one. 25s comfortably clears normal dev-mode compile lag while still
 * being a bounded wait, not a real one.
 */
const CONNECT_STEP_TIMEOUT_MS = 25_000;

function withTimeout<T>(promise: Promise<T>, message: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(message)), CONNECT_STEP_TIMEOUT_MS);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

export class LiveKitGeminiProvider implements VoiceProvider {
  private readonly callSource: VoiceCallSource;

  private room: Room | null = null;
  private events: VoiceProviderEvents = {};

  private state: VoiceCallState = 'idle';
  private muted = false;
  private intentionalDisconnect = false;

  private remoteStream: MediaStream | null = null;
  private micPublication: LocalTrackPublication | null = null;

  /** Keys a growing/streaming transcript segment by its `lk.segment_id`, mirroring the streaming-bubble handling VoiceWidget already does for the OpenAI path - only relevant while a segment's interim updates are still arriving. */
  private segmentBuffers = new Map<string, string>();

  constructor(callSource: VoiceCallSource) {
    this.callSource = callSource;
  }

  async connect({ sessionId, localStream, events }: VoiceProviderConnectOptions): Promise<void> {
    this.events = events;
    this.intentionalDisconnect = false;
    this.setState('connecting');

    // `room` is also tracked as a local (not just `this.room`) so the catch
    // block below can always reach it for teardown even if something throws
    // between `new Room()` and the field assignment.
    let room: Room | null = null;
    try {
      const credentials = await this.fetchLiveKitCredentials(sessionId);

      room = new Room();
      this.room = room;
      this.registerRoomListeners(room);

      await withTimeout(room.connect(credentials.url, credentials.token), 'Could not establish a secure connection in time. Please try again.');
      this.setState('connected');

      const audioTrack = localStream.getAudioTracks()[0];
      if (audioTrack) {
        this.micPublication = await withTimeout(
          room.localParticipant.publishTrack(audioTrack, { source: Track.Source.Microphone, name: 'microphone' }),
          'Could not publish your microphone in time. Please try again.',
        );
        diag('local mic track published', { sid: this.micPublication.trackSid, trackName: this.micPublication.trackName });
        if (this.muted) void this.micPublication.mute();
      } else {
        diag('no local audio track to publish - localStream had zero audio tracks');
      }
    } catch (error) {
      // Guaranteed cleanup: whatever step failed above, nothing partially
      // set up here (the Room instance, its listeners, a half-published
      // track) may survive this rejection. The raw MediaStream itself is
      // not ours to stop - the caller (VoiceWidget/useVoiceAudio) owns it -
      // but everything LiveKit-side that we created must go.
      await this.teardown(room);
      this.setState('error');
      throw error;
    }
  }

  async disconnect(): Promise<void> {
    this.intentionalDisconnect = true;
    const room = this.room;
    await this.teardown(room);
    this.setState('disconnected');
  }

  /** Shared by both the failure path in `connect()` and the public `disconnect()` - always clears every LiveKit-side reference and closes the room, so no path can leave a half-connected Room object running in the background. Safe to call with `room: null` and safe to call twice. */
  private async teardown(room: Room | null): Promise<void> {
    this.segmentBuffers.clear();
    this.room = null;
    this.remoteStream = null;
    this.micPublication = null;
    await room?.disconnect().catch(() => {});
  }

  /** Bookkeeping mirrors OpenAIRealtimeProvider's setMuted - VoiceWidget (via useVoiceAudio) already disables the underlying MediaStreamTrack directly; this additionally tells LiveKit the publication is muted, which is what other participants (i.e. the agent) see. */
  setMuted(muted: boolean): void {
    this.muted = muted;
    if (muted) void this.micPublication?.mute();
    else void this.micPublication?.unmute();
    this.setState(muted ? 'muted' : 'listening');
  }

  getState(): VoiceCallState {
    return this.state;
  }

  getRemoteStream(): MediaStream | null {
    return this.remoteStream;
  }

  // ---------------------------------------------------------------------

  private async fetchLiveKitCredentials(sessionId: string): Promise<LiveKitTokenResponse> {
    // AbortController, not just withTimeout around the await, so a slow
    // response's underlying request is actually cancelled rather than left
    // running in the background once we give up waiting on it.
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), CONNECT_STEP_TIMEOUT_MS);
    try {
      const response = await fetch('/api/voice/livekit-token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId, callSource: this.callSource }),
        signal: controller.signal,
      });
      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as { error?: string } | null;
        throw new Error(body?.error ?? 'Could not start the voice connection.');
      }
      return (await response.json()) as LiveKitTokenResponse;
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        throw new Error('Could not reach the voice service in time. Please try again.');
      }
      throw error;
    } finally {
      clearTimeout(timer);
    }
  }

  private registerRoomListeners(room: Room): void {
    room
      .on(RoomEvent.TrackSubscribed, (track: RemoteTrack, pub: RemoteTrackPublication, participant: RemoteParticipant) => {
        diag('remote track subscribed', {
          fromIdentity: participant.identity,
          isAgent: participant.isAgent,
          kind: track.kind,
          sid: pub.trackSid,
          hasMediaStreamTrack: Boolean(track.mediaStreamTrack),
        });
        if (!participant.isAgent) return;
        this.remoteStream = track.mediaStream ?? new MediaStream([track.mediaStreamTrack]);
        diag('remoteStream set on provider - NOTE: this alone does not play anything; VoiceWidget.attachRemoteAudio() must still run (currently only triggered from onStateChange)', {
          streamId: this.remoteStream.id,
          audioTracks: this.remoteStream.getAudioTracks().length,
        });
      })
      .on(RoomEvent.ParticipantConnected, (participant: RemoteParticipant) => {
        diag('participant connected', { identity: participant.identity, isAgent: participant.isAgent, attributes: participant.attributes });
        if (participant.isAgent) this.applyAgentState(participant.attributes[ATTRIBUTE_AGENT_STATE]);
      })
      .on(RoomEvent.ParticipantAttributesChanged, (changed: Record<string, string>, participant: Participant) => {
        if (participant.isAgent) diag('agent attributes changed', { changed });
        if (participant.isAgent && ATTRIBUTE_AGENT_STATE in changed) {
          this.applyAgentState(changed[ATTRIBUTE_AGENT_STATE]);
        }
      })
      .on(RoomEvent.ConnectionStateChanged, (connectionState: ConnectionState) => {
        if (connectionState === ConnectionState.Reconnecting) this.setState('reconnecting');
        else if (connectionState === ConnectionState.Connected && this.state === 'reconnecting') this.setState('connected');
        else if (connectionState === ConnectionState.Disconnected && !this.intentionalDisconnect) {
          this.setState('error');
          this.events.onError?.(new Error('Lost connection to the voice assistant.'));
        }
      })
      .on(RoomEvent.ConnectionQualityChanged, (quality: ConnectionQuality, participant: Participant) => {
        if (participant.isLocal) this.events.onConnectionQualityChange?.(CONNECTION_QUALITY_MAP[quality] ?? 'unknown');
      })
      .on(RoomEvent.ActiveSpeakersChanged, (speakers: Participant[]) => {
        // Ground truth (SFU-side, not our own volume meter) that real
        // microphone audio packets are actually arriving and being
        // classified as speech - proves stage 1 (mic -> LiveKit) regardless
        // of what happens downstream.
        const local = speakers.find((speaker) => speaker.isLocal);
        if (local) diag('local participant detected as an active speaker (real mic audio is flowing)', { audioLevel: local.audioLevel });
        const agentSpeaking = speakers.find((speaker) => !speaker.isLocal);
        if (agentSpeaking) diag('agent detected as an active speaker', { identity: agentSpeaking.identity, audioLevel: agentSpeaking.audioLevel });
      });

    room.registerTextStreamHandler(TRANSCRIPTION_TOPIC, (reader: TextStreamReader, participantInfo: { identity: string }) => {
      void this.handleTranscriptionStream(room, reader, participantInfo);
    });
  }

  private async handleTranscriptionStream(
    room: Room,
    reader: TextStreamReader,
    participantInfo: { identity: string },
  ): Promise<void> {
    const attributes = reader.info.attributes ?? {};
    const segmentId = attributes['lk.segment_id'];
    const isFinal = attributes[ATTRIBUTE_TRANSCRIPTION_FINAL] === 'true';

    let text: string;
    try {
      text = await reader.readAll();
    } catch {
      return;
    }
    if (!text && !isFinal) return;

    if (segmentId) {
      if (text) this.segmentBuffers.set(segmentId, text);
      else text = this.segmentBuffers.get(segmentId) ?? '';
      if (isFinal) this.segmentBuffers.delete(segmentId);
    }

    const speaker: VoiceSpeaker = participantInfo.identity === room.localParticipant.identity ? 'VISITOR' : 'ASSISTANT';
    this.events.onTranscript?.({ speaker, text, isFinal });
  }

  private applyAgentState(rawState: string | undefined): void {
    diag('applyAgentState', { rawState, mapped: rawState ? AGENT_STATE_TO_CALL_STATE[rawState] : undefined, muted: this.muted });
    if (!rawState) return;
    const mapped = AGENT_STATE_TO_CALL_STATE[rawState];
    if (mapped && !this.muted) this.setState(mapped);
  }

  private setState(next: VoiceCallState): void {
    if (this.state === next) return;
    diag('setState (fires onStateChange -> VoiceWidget.attachRemoteAudio)', { from: this.state, to: next });
    this.state = next;
    this.events.onStateChange?.(next);
  }
}
