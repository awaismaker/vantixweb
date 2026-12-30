import type {
  VoiceProvider,
  VoiceProviderConnectOptions,
  VoiceProviderEvents,
  VoiceConnectionQuality,
} from '@/server/voice/types/provider';
import type { VoiceCallState } from '@/server/voice/types/state';
import type { VoiceCallSource } from '@/server/voice/types/session';

/**
 * A real `VoiceProvider`: a WebRTC connection straight from this browser to
 * OpenAI's Realtime API. Our Next.js server is in this path exactly once,
 * for one request - minting the ephemeral token below - and never touches
 * a single audio packet. That is the whole point of using WebRTC here
 * instead of relaying audio through our own server: lower latency, and a
 * server that has nothing to buffer or forward.
 *
 * See src/server/voice/realtime/realtime-session.service.ts for the
 * server side of this, and this file's `connect()` for the WebRTC
 * handshake itself.
 */

type RealtimeSessionCredentials = {
  clientSecret: { value: string; expiresAt: string };
  model: string;
};

const REALTIME_WEBRTC_ENDPOINT = 'https://api.openai.com/v1/realtime';

const MAX_RECONNECT_ATTEMPTS = 3;

/**
 * The two silence check-ins from the sprint brief, as one-off
 * `response.create` instruction overrides (see the class's silence-timer
 * methods below for why they have to be sent, not just described in the
 * system prompt). Short and generic - unlike the full prompt in
 * system-prompt.ts, there is nothing here that needs to stay server-side.
 */
const SILENCE_NUDGE_INSTRUCTIONS = {
  first: 'The visitor has gone quiet for a few seconds. Say one short, warm, natural reassurance like "Take your time" or "No rush at all" - nothing more, and do not ask a question.',
  second: 'The visitor is still quiet. Say one brief, warm line like "I\'m still here whenever you\'re ready" - nothing more, and do not ask a question.',
} as const;

const SILENCE_CHECK_INTERVAL_MS = 2000;
const FIRST_NUDGE_AFTER_MS = 8000;
const SECOND_NUDGE_AFTER_MS = 20000;

const STATS_INTERVAL_MS = 4000;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export class OpenAIRealtimeProvider implements VoiceProvider {
  private readonly callSource: VoiceCallSource;

  private peerConnection: RTCPeerConnection | null = null;
  private dataChannel: RTCDataChannel | null = null;
  private localStream: MediaStream | null = null;
  private remoteStream: MediaStream | null = null;
  private events: VoiceProviderEvents = {};

  private state: VoiceCallState = 'idle';
  private muted = false;
  private intentionalDisconnect = false;
  private reconnectAttempts = 0;

  private silenceTimer: ReturnType<typeof setInterval> | null = null;
  private statsTimer: ReturnType<typeof setInterval> | null = null;
  private lastActivityAt = Date.now();
  private nudgesSentThisEpisode = 0;

  private assistantTranscriptBuffer = '';

  constructor(callSource: VoiceCallSource) {
    this.callSource = callSource;
  }

  async connect({ sessionId, localStream, events }: VoiceProviderConnectOptions): Promise<void> {
    void sessionId; // not needed by the WebRTC handshake itself - kept in the interface for providers that do need it (e.g. to tag server-side logs)
    this.localStream = localStream;
    this.events = events;
    this.intentionalDisconnect = false;
    this.reconnectAttempts = 0;
    await this.establishConnection();
  }

  async disconnect(): Promise<void> {
    this.intentionalDisconnect = true;
    this.stopSilenceWatch();
    this.stopStatsWatch();
    this.teardownPeerConnection();
    this.setState('disconnected');
  }

  /**
   * Bookkeeping only - the caller (VoiceWidget, via useVoiceAudio) owns the
   * microphone stream and already disables its tracks directly. Having
   * both this method and the track toggle mute the same track would be
   * harmless (idempotent) but redundant; this exists so the provider's own
   * `getState()` stays accurate and so the silence timer knows to stand
   * down while muted - a muted visitor being quiet is expected, not
   * something to nudge about.
   */
  setMuted(muted: boolean): void {
    this.muted = muted;
    this.setState(muted ? 'muted' : 'listening');
  }

  getState(): VoiceCallState {
    return this.state;
  }

  getRemoteStream(): MediaStream | null {
    return this.remoteStream;
  }

  // ---------------------------------------------------------------------
  // Connection lifecycle
  // ---------------------------------------------------------------------

  private async establishConnection(): Promise<void> {
    this.setState('connecting');

    const credentials = await this.fetchEphemeralToken();
    const peerConnection = new RTCPeerConnection();
    this.peerConnection = peerConnection;

    for (const track of this.localStream?.getAudioTracks() ?? []) {
      peerConnection.addTrack(track, this.localStream!);
    }

    peerConnection.ontrack = (event) => {
      this.remoteStream = event.streams[0] ?? null;
    };

    peerConnection.onconnectionstatechange = () => this.handleConnectionStateChange();

    const dataChannel = peerConnection.createDataChannel('oai-events');
    this.dataChannel = dataChannel;
    dataChannel.addEventListener('open', () => this.handleDataChannelOpen());
    dataChannel.addEventListener('message', (event) => this.handleServerEvent(event));
    dataChannel.addEventListener('close', () => this.handleDataChannelClose());

    const offer = await peerConnection.createOffer();
    await peerConnection.setLocalDescription(offer);

    const answerSdp = await this.exchangeSdp(credentials, offer.sdp ?? '');
    await peerConnection.setRemoteDescription({ type: 'answer', sdp: answerSdp });
  }

  private teardownPeerConnection(): void {
    this.dataChannel?.close();
    this.dataChannel = null;
    this.peerConnection?.close();
    this.peerConnection = null;
    this.remoteStream = null;
    // this.localStream is deliberately left alone - it is owned by the caller.
  }

  private async fetchEphemeralToken(): Promise<RealtimeSessionCredentials> {
    const response = await fetch('/api/voice/realtime-token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ callSource: this.callSource }),
    });
    if (!response.ok) {
      const body = (await response.json().catch(() => null)) as { error?: string } | null;
      throw new Error(body?.error ?? 'Could not start the voice connection.');
    }
    return response.json() as Promise<RealtimeSessionCredentials>;
  }

  /** The one HTTP call that goes directly from this browser to OpenAI, authenticated with the ephemeral secret only - never the real API key. */
  private async exchangeSdp(credentials: RealtimeSessionCredentials, offerSdp: string): Promise<string> {
    const response = await fetch(`${REALTIME_WEBRTC_ENDPOINT}?model=${encodeURIComponent(credentials.model)}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${credentials.clientSecret.value}`,
        'Content-Type': 'application/sdp',
      },
      body: offerSdp,
    });
    if (!response.ok) throw new Error('The voice provider could not be reached.');
    return response.text();
  }

  // ---------------------------------------------------------------------
  // Reconnection
  // ---------------------------------------------------------------------

  private handleConnectionStateChange(): void {
    const connectionState = this.peerConnection?.connectionState;
    if ((connectionState === 'failed' || connectionState === 'disconnected') && !this.intentionalDisconnect) {
      void this.attemptReconnect();
    }
  }

  private handleDataChannelClose(): void {
    if (this.intentionalDisconnect || this.state === 'reconnecting') return;
    void this.attemptReconnect();
  }

  private async attemptReconnect(): Promise<void> {
    if (this.intentionalDisconnect) return;

    if (this.reconnectAttempts >= MAX_RECONNECT_ATTEMPTS) {
      this.setState('error');
      this.events.onError?.(new Error('Lost connection to the voice assistant and could not reconnect.'));
      return;
    }

    this.reconnectAttempts += 1;
    this.setState('reconnecting');
    this.stopSilenceWatch();
    this.stopStatsWatch();
    this.teardownPeerConnection();

    // Exponential backoff: 1s, 2s, 4s.
    await sleep(1000 * 2 ** (this.reconnectAttempts - 1));
    if (this.intentionalDisconnect) return;

    try {
      await this.establishConnection();
      this.reconnectAttempts = 0;
    } catch (error) {
      this.events.onError?.(error instanceof Error ? error : new Error('Reconnection failed.'));
      await this.attemptReconnect();
    }
  }

  // ---------------------------------------------------------------------
  // Realtime data-channel protocol
  // ---------------------------------------------------------------------

  private handleDataChannelOpen(): void {
    this.setState('connected');
    this.touchActivity();
    this.startSilenceWatch();
    this.startStatsWatch();
    // The visitor hears a greeting before saying anything - see the system
    // prompt's "How you open the call" section. Nothing to send but the
    // bare request: voice, instructions and turn detection are already
    // fixed for this session server-side.
    this.sendClientEvent({ type: 'response.create' });
  }

  private handleServerEvent(event: MessageEvent<string>): void {
    let data: { type?: string; delta?: string; transcript?: string; error?: { message?: string } };
    try {
      data = JSON.parse(event.data);
    } catch {
      return;
    }

    switch (data.type) {
      case 'input_audio_buffer.speech_started':
        // The visitor started talking - including mid-response, which is
        // the interruption case. OpenAI's server-side VAD (configured in
        // realtime-session.service.ts) truncates the assistant's
        // in-flight audio on its own; this only needs to move our own
        // state and silence timer, not stop anything itself.
        this.touchActivity();
        if (!this.muted) this.setState('listening');
        break;

      case 'input_audio_buffer.speech_stopped':
        this.touchActivity();
        break;

      case 'conversation.item.input_audio_transcription.completed':
        this.touchActivity();
        if (data.transcript) {
          this.events.onTranscript?.({ speaker: 'VISITOR', text: data.transcript, isFinal: true });
        }
        break;

      case 'response.created':
        this.touchActivity();
        this.assistantTranscriptBuffer = '';
        this.setState('thinking');
        break;

      case 'response.audio_transcript.delta':
        if (this.state !== 'speaking') this.setState('speaking');
        this.assistantTranscriptBuffer += data.delta ?? '';
        this.events.onTranscript?.({ speaker: 'ASSISTANT', text: this.assistantTranscriptBuffer, isFinal: false });
        break;

      case 'response.audio_transcript.done':
        this.touchActivity();
        this.events.onTranscript?.({
          speaker: 'ASSISTANT',
          text: data.transcript ?? this.assistantTranscriptBuffer,
          isFinal: true,
        });
        this.assistantTranscriptBuffer = '';
        break;

      case 'response.done':
        this.touchActivity();
        if (!this.muted) this.setState('listening');
        break;

      case 'error':
        this.events.onError?.(new Error(data.error?.message ?? 'The voice assistant reported an error.'));
        break;

      default:
        // The Realtime protocol has many more event types (item lifecycle,
        // rate-limit notices, function-call scaffolding for a later
        // sprint...) that this sprint's UI has no use for yet - silently
        // ignoring them is correct, not a gap.
        break;
    }
  }

  private sendClientEvent(event: Record<string, unknown>): void {
    if (this.dataChannel?.readyState !== 'open') return;
    this.dataChannel.send(JSON.stringify(event));
  }

  // ---------------------------------------------------------------------
  // Silence detection
  // ---------------------------------------------------------------------

  private touchActivity(): void {
    this.lastActivityAt = Date.now();
    this.nudgesSentThisEpisode = 0;
  }

  private startSilenceWatch(): void {
    this.stopSilenceWatch();
    this.silenceTimer = setInterval(() => {
      // Only nudge while genuinely waiting on the visitor - not while
      // muted, mid-response, or already past two nudges this episode (see
      // "Never spam messages" in the sprint brief).
      if (this.state !== 'listening' || this.nudgesSentThisEpisode >= 2) return;

      const elapsed = Date.now() - this.lastActivityAt;
      if (this.nudgesSentThisEpisode === 0 && elapsed >= FIRST_NUDGE_AFTER_MS) {
        this.nudgesSentThisEpisode = 1;
        this.sendClientEvent({ type: 'response.create', response: { instructions: SILENCE_NUDGE_INSTRUCTIONS.first } });
      } else if (this.nudgesSentThisEpisode === 1 && elapsed >= SECOND_NUDGE_AFTER_MS) {
        this.nudgesSentThisEpisode = 2;
        this.sendClientEvent({ type: 'response.create', response: { instructions: SILENCE_NUDGE_INSTRUCTIONS.second } });
      }
    }, SILENCE_CHECK_INTERVAL_MS);
  }

  private stopSilenceWatch(): void {
    if (this.silenceTimer !== null) clearInterval(this.silenceTimer);
    this.silenceTimer = null;
  }

  // ---------------------------------------------------------------------
  // Connection quality
  // ---------------------------------------------------------------------

  private startStatsWatch(): void {
    this.stopStatsWatch();
    this.statsTimer = setInterval(() => void this.sampleConnectionQuality(), STATS_INTERVAL_MS);
  }

  private stopStatsWatch(): void {
    if (this.statsTimer !== null) clearInterval(this.statsTimer);
    this.statsTimer = null;
  }

  private async sampleConnectionQuality(): Promise<void> {
    const peerConnection = this.peerConnection;
    if (!peerConnection) return;

    let quality: VoiceConnectionQuality = 'unknown';
    try {
      const stats = await peerConnection.getStats();
      stats.forEach((report) => {
        if (report.type === 'candidate-pair' && report.state === 'succeeded' && typeof report.currentRoundTripTime === 'number') {
          const roundTripMs = report.currentRoundTripTime * 1000;
          quality = roundTripMs < 150 ? 'good' : roundTripMs < 350 ? 'fair' : 'poor';
        }
      });
    } catch {
      quality = 'unknown';
    }
    this.events.onConnectionQualityChange?.(quality);
  }

  // ---------------------------------------------------------------------

  private setState(next: VoiceCallState): void {
    if (this.state === next) return;
    this.state = next;
    this.events.onStateChange?.(next);
  }
}
