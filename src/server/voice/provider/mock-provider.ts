import type { VoiceProvider, VoiceProviderConnectOptions, VoiceProviderEvents } from '../types/provider';
import type { VoiceCallState } from '../types/state';

/**
 * A `VoiceProvider` that does nothing real.
 *
 * This exists to prove the interface in types/provider.ts is actually
 * implementable end-to-end, and to give local development and any future
 * test suite something to run the UI state machine against with no OpenAI
 * key configured. It is not wired into VoiceWidget in production - see
 * that file's doc comment on why a visitor with no real provider
 * configured sees a clear "unavailable" error instead of a fake
 * conversation.
 *
 * No `server-only` marker: unlike the Prisma-backed services in this
 * directory, this class touches no secrets and no Node APIs - it is pure
 * logic, equally valid to import from a client component (for manual UI
 * testing) or a server context.
 *
 * `connect` resolves immediately and reports 'connected' once; it never
 * fires a transcript or moves itself into 'listening'/'speaking' on its
 * own, because producing fake speech events would misrepresent this as a
 * working conversation loop.
 */
export class MockVoiceProvider implements VoiceProvider {
  private state: VoiceCallState = 'idle';
  private events: VoiceProviderEvents = {};

  async connect({ events }: VoiceProviderConnectOptions): Promise<void> {
    this.events = events;
    this.state = 'connecting';
    this.events.onStateChange?.(this.state);

    this.state = 'connected';
    this.events.onStateChange?.(this.state);
  }

  async disconnect(): Promise<void> {
    if (this.state === 'disconnected') return;
    this.state = 'disconnected';
    this.events.onStateChange?.(this.state);
  }

  setMuted(muted: boolean): void {
    this.state = muted ? 'muted' : 'connected';
    this.events.onStateChange?.(this.state);
  }

  getState(): VoiceCallState {
    return this.state;
  }

  getRemoteStream(): MediaStream | null {
    return null;
  }
}
