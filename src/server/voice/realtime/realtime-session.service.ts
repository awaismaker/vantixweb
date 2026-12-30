import 'server-only';
import { env } from '@/server/env';
import { logger } from '@/server/logger';
import { ConfigurationError } from '@/server/errors';
import { buildVoiceSystemPrompt } from '../config/system-prompt';
import type { VoiceCallSource } from '../types/session';

/**
 * The only module that talks to OpenAI's control-plane REST API - plain
 * `fetch`, no `openai` package, for the same reason src/server/email/client.ts
 * avoids the Resend SDK: it is a thin wrapper over one HTTP request, and a
 * whole dependency is a heavy price for that.
 *
 * This mints an ephemeral Realtime session: our server, holding the real
 * `OPENAI_API_KEY`, asks OpenAI for a short-lived `client_secret` scoped to
 * one session, with the voice, the system prompt and turn-detection
 * already configured. The browser receives only that short-lived secret -
 * see /api/voice/realtime-token/route.ts - and uses it to open a WebRTC
 * connection directly to OpenAI. Our server is never in the audio path.
 */

const log = logger.child('voice.realtime');

const REALTIME_SESSIONS_ENDPOINT = 'https://api.openai.com/v1/realtime/sessions';

export type RealtimeClientSecret = {
  value: string;
  expiresAt: string;
};

export type RealtimeSessionCredentials = {
  clientSecret: RealtimeClientSecret;
  model: string;
};

type OpenAIRealtimeSessionResponse = {
  client_secret: { value: string; expires_at: number };
  model?: string;
};

/**
 * Mints a Realtime session scoped for one voice-widget call.
 *
 * `server_vad` turn detection is what makes interruption support work
 * without any custom logic on our side: OpenAI's own voice-activity
 * detector notices the visitor has started talking (even mid-response) and
 * the Realtime protocol truncates/cancels the assistant's in-flight audio
 * for us. `input_audio_transcription` is turned on so the visitor's own
 * speech comes back as text too (see OpenAIRealtimeProvider's transcript
 * handling) - without it we would only ever see the assistant's side of
 * the conversation.
 */
export async function createRealtimeSession(callSource: VoiceCallSource): Promise<RealtimeSessionCredentials> {
  if (!env.OPENAI_API_KEY) {
    throw new ConfigurationError('Voice assistant is not configured - OPENAI_API_KEY is not set.');
  }

  const body = {
    model: env.OPENAI_REALTIME_MODEL,
    voice: env.OPENAI_REALTIME_VOICE,
    modalities: ['audio', 'text'],
    instructions: buildVoiceSystemPrompt(callSource),
    input_audio_transcription: { model: 'whisper-1' },
    turn_detection: {
      type: 'server_vad',
      threshold: 0.5,
      prefix_padding_ms: 300,
      silence_duration_ms: 500,
    },
  };

  let response: Response;
  try {
    response = await fetch(REALTIME_SESSIONS_ENDPOINT, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.OPENAI_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });
  } catch (error) {
    log.error('failed to reach OpenAI to mint a realtime session', {
      detail: error instanceof Error ? error.message : String(error),
    });
    throw new ConfigurationError('Could not reach the voice provider.');
  }

  if (!response.ok) {
    const detail = await response.text().catch(() => response.statusText);
    log.error('OpenAI rejected the realtime session request', { status: response.status, detail });
    throw new ConfigurationError('The voice provider rejected the connection request.');
  }

  const data = (await response.json()) as OpenAIRealtimeSessionResponse;

  log.info('realtime session minted', { callSource, model: body.model });

  return {
    clientSecret: {
      value: data.client_secret.value,
      expiresAt: new Date(data.client_secret.expires_at * 1000).toISOString(),
    },
    model: body.model,
  };
}
