import 'server-only';
import { env } from '@/server/env';

/**
 * Voice assistant limits and flags.
 *
 * Plain constants rather than new entries in src/server/env.ts on purpose:
 * nothing here is a secret or a per-deployment setting, so it does not
 * belong in the environment-validation contract that file exists to guard.
 * `PROVIDER` below is the one exception - it's a real, validated env var
 * (env.ts's VOICE_PROVIDER), just re-exposed here so every other voice
 * module keeps importing one thing (VOICE_CONFIG) instead of two.
 */
export const VOICE_CONFIG = {
  /** Hard ceiling on a single call. The UI should end the call itself well before this. */
  MAX_SESSION_DURATION_SECONDS: 15 * 60,

  /** How long a session may sit in a non-terminal state with no activity before pipeline.ts treats it as abandoned. */
  IDLE_TIMEOUT_SECONDS: 90,

  /** Defensive cap on a single transcript line - a runaway provider should not be able to write an unbounded row. */
  MAX_TRANSCRIPT_TEXT_LENGTH: 4000,

  /**
   * Sprint 5.1 ships the widget disabled by default in production until Sprint 5.2 has something real behind it. Development always sees it, so the whole shell is exercisable while it's being built. Getter so importing this config never reads runtime env at build time.
   */
  get ENABLED() {
    return process.env.NODE_ENV !== 'production' || process.env.VOICE_ASSISTANT_ENABLED === '1';
  },

  /**
   * Which live-call provider VoiceWidget instantiates - 'openai' (default) or 'livekit-gemini'. Both providers ship at once; this only picks which one a visitor's call goes through. Getter so importing this config does not trigger env validation during Next.js build.
   */
  get PROVIDER() {
    return env.VOICE_PROVIDER;
  },
} as const;
