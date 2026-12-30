'use client';

import { useCallback, useReducer, useRef } from 'react';
import { VOICE_STATE_TRANSITIONS, type VoiceCallState } from '@/server/voice/types/state';

export type VoiceCallAction =
  | 'CONNECT'
  | 'CONNECTED'
  | 'LISTEN'
  | 'THINK'
  | 'SPEAK'
  | 'PAUSE'
  | 'RESUME'
  | 'MUTE'
  | 'UNMUTE'
  | 'RECONNECTING'
  | 'DISCONNECT'
  | 'ERROR'
  | 'RESET'
  | 'END'
  | 'COMPLETE';

const ACTION_TARGET: Record<VoiceCallAction, VoiceCallState> = {
  CONNECT: 'connecting',
  CONNECTED: 'connected',
  LISTEN: 'listening',
  THINK: 'thinking',
  SPEAK: 'speaking',
  PAUSE: 'paused',
  RESUME: 'listening',
  MUTE: 'muted',
  UNMUTE: 'listening',
  RECONNECTING: 'reconnecting',
  DISCONNECT: 'disconnected',
  ERROR: 'error',
  RESET: 'idle',
  END: 'ending',
  COMPLETE: 'completed',
};

/**
 * Sprint 5.2: the reverse of ACTION_TARGET, one canonical action per state.
 * OpenAIRealtimeProvider reports facts about a real connection (`onStateChange`
 * fires with a `VoiceCallState`, not a UI action - a provider has no
 * business knowing this reducer's action vocabulary) - `applyProviderState`
 * below uses this to translate a reported state into the matching action.
 * Where several actions share a target (LISTEN/RESUME/UNMUTE all reach
 * "listening"), any one of them produces an identical resulting state, so
 * picking one canonical action per state loses nothing.
 */
const STATE_TO_ACTION: Record<VoiceCallState, VoiceCallAction> = {
  idle: 'RESET',
  connecting: 'CONNECT',
  connected: 'CONNECTED',
  listening: 'LISTEN',
  thinking: 'THINK',
  speaking: 'SPEAK',
  paused: 'PAUSE',
  muted: 'MUTE',
  reconnecting: 'RECONNECTING',
  disconnected: 'DISCONNECT',
  error: 'ERROR',
  ending: 'END',
  completed: 'COMPLETE',
};

/** These four are always reachable regardless of the transition table - a call must always be endable, and an error, a reconnect or a reset must never get "stuck" behind a transition the current state doesn't otherwise permit. */
const ALWAYS_ALLOWED: VoiceCallAction[] = ['DISCONNECT', 'ERROR', 'RESET', 'RECONNECTING', 'END'];

function reducer(current: VoiceCallState, action: VoiceCallAction): VoiceCallState {
  const target = ACTION_TARGET[action];
  if (target === current) return current;

  if (!ALWAYS_ALLOWED.includes(action) && !VOICE_STATE_TRANSITIONS[current].includes(target)) {
    if (process.env.NODE_ENV !== 'production') {
      console.warn(`[voice] ignored illegal transition: ${current} -> ${target} (via ${action})`);
    }
    return current;
  }

  return target;
}

/**
 * The voice widget's state machine. A plain `useReducer` rather than a
 * dedicated state-machine library - eleven states and a transition table
 * this small do not need a new dependency, and every animated component
 * (VoiceModal, CallStatus, ...) only needs a `VoiceCallState` value and a
 * dispatch function, both of which `useReducer` already gives for free.
 */
export function useVoiceCallState(initial: VoiceCallState = 'idle') {
  const [state, dispatch] = useReducer(reducer, initial);

  // Exposed so effects can read the latest state without re-subscribing -
  // the same escape hatch React's own docs recommend over stale closures
  // in a cleanup function that fires after several renders.
  const stateRef = useRef(state);
  stateRef.current = state;

  const send = useCallback((action: VoiceCallAction) => dispatch(action), []);

  /** For a `VoiceProvider`'s `onStateChange` - see STATE_TO_ACTION's doc comment. */
  const applyProviderState = useCallback((next: VoiceCallState) => dispatch(STATE_TO_ACTION[next]), []);

  return { state, send, applyProviderState, stateRef };
}
