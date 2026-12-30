/**
 * The voice widget's UI state machine.
 *
 * Deliberately not a Prisma enum - see the doc comment on
 * VoiceSession.currentState in schema.prisma for why. This file has no
 * `server-only` marker and no Prisma import, so it is safe for the client
 * components that render each state (VoiceModal, CallStatus, ...) to import
 * directly, and for the server (session.service.ts) to use as the type of
 * the column it writes.
 */

export const VOICE_CALL_STATES = [
  'idle',
  'connecting',
  'connected',
  'listening',
  'thinking',
  'speaking',
  'paused',
  'muted',
  /** Sprint 5.2: the WebRTC connection dropped mid-call and OpenAIRealtimeProvider is retrying - distinct from `connecting` (the first attempt) and `error` (retries exhausted). */
  'reconnecting',
  'disconnected',
  'error',
  /** Sprint 5.3: "End call" was pressed - the provider is tearing down and the transcript is being turned into a report. Distinct from `disconnected`, which is instant and terminal; this is a brief, visible wait. */
  'ending',
  /** Sprint 5.3: the report finished (or failed and gave up) and the visitor is looking at the post-call summary screen. */
  'completed',
] as const;

export type VoiceCallState = (typeof VOICE_CALL_STATES)[number];

export function isVoiceCallState(value: string): value is VoiceCallState {
  return (VOICE_CALL_STATES as readonly string[]).includes(value);
}

/**
 * Legal next states from a given state.
 *
 * Advisory, the same way `STATUS_FLOW` in src/lib/leads.ts is advisory: it is
 * what `useVoiceCallState` consults to decide whether a transition is a
 * no-op or a real change, not a security boundary - there is nothing to
 * enforce server-side here, since the state machine only ever runs in the
 * visitor's own browser.
 */
export const VOICE_STATE_TRANSITIONS: Record<VoiceCallState, VoiceCallState[]> = {
  idle: ['connecting'],
  connecting: ['connected', 'error', 'disconnected'],
  connected: ['listening', 'thinking', 'speaking', 'muted', 'paused', 'reconnecting', 'disconnected', 'error'],
  listening: ['thinking', 'speaking', 'muted', 'paused', 'reconnecting', 'disconnected', 'error'],
  thinking: ['speaking', 'listening', 'paused', 'reconnecting', 'disconnected', 'error'],
  speaking: ['listening', 'thinking', 'muted', 'paused', 'reconnecting', 'disconnected', 'error'],
  paused: ['listening', 'connected', 'reconnecting', 'disconnected', 'error'],
  muted: ['listening', 'connected', 'reconnecting', 'disconnected', 'error'],
  reconnecting: ['connected', 'listening', 'disconnected', 'error'],
  disconnected: ['idle', 'connecting'],
  error: ['idle', 'connecting'],
  ending: ['completed', 'idle', 'disconnected'],
  completed: ['idle', 'connecting'],
};

/** Human-readable label + subtitle copy for each state, shown in CallStatus/VoiceModal. */
export const VOICE_STATE_COPY: Record<VoiceCallState, { label: string; subtitle: string }> = {
  idle: { label: 'Ready', subtitle: 'Tap the microphone to start.' },
  connecting: { label: 'Connecting…', subtitle: 'Setting up a secure connection.' },
  connected: { label: 'Connected', subtitle: 'You’re through. One moment…' },
  listening: { label: 'Listening…', subtitle: 'Go ahead, we’re listening.' },
  thinking: { label: 'Thinking…', subtitle: 'Working on a response.' },
  speaking: { label: 'Speaking…', subtitle: 'Playing the response.' },
  paused: { label: 'Paused', subtitle: 'Call paused. Resume when ready.' },
  muted: { label: 'Muted', subtitle: 'Your microphone is off.' },
  reconnecting: { label: 'Reconnecting…', subtitle: 'Hang tight, picking the call back up.' },
  disconnected: { label: 'Disconnected', subtitle: 'The call has ended.' },
  error: { label: 'Something went wrong', subtitle: 'Please try again in a moment.' },
  ending: { label: 'Ending call…', subtitle: 'Wrapping up and saving your conversation.' },
  completed: { label: 'Thanks for calling', subtitle: 'Your conversation has been summarized.' },
};

/** States in which the visitor is actively in a live call (used to gate the "End call" control, timer, etc). */
export const ACTIVE_VOICE_STATES: VoiceCallState[] = [
  'connected',
  'listening',
  'thinking',
  'speaking',
  'paused',
  'muted',
  'reconnecting',
];
