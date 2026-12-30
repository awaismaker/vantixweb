import 'server-only';
import { AccessToken, AgentDispatchClient } from 'livekit-server-sdk';
import { env } from '@/server/env';
import { logger } from '@/server/logger';
import { ConfigurationError } from '@/server/errors';
import { buildVoiceSystemPrompt } from '../config/system-prompt';
import type { VoiceCallSource } from '../types/session';

/**
 * Mints a LiveKit room + access token for one call, and explicitly dispatches
 * the Gemini Live agent (a separately deployed process - see agent/) into
 * that room. The browser never talks to LiveKit's own REST API directly, only
 * to the token this returns - see /api/voice/livekit-token/route.ts.
 *
 * Mirrors realtime-session.service.ts's role for the OpenAI path: this is the
 * one module holding LIVEKIT_API_SECRET, called from exactly one route.
 */

const log = logger.child('voice.livekit');

/**
 * Must exactly match the `agentName` the worker registers with in
 * agent/src/agent.ts - that literal string is how a dispatched job finds this
 * worker. The two projects are deployed separately, so this is a matching
 * literal on both sides, not a shared import.
 */
const AGENT_NAME = 'vantage-voice-agent';

export type LiveKitVoiceCredentials = {
  url: string;
  token: string;
  roomName: string;
};

function requireLiveKitConfig() {
  if (!env.LIVEKIT_URL || !env.LIVEKIT_API_KEY || !env.LIVEKIT_API_SECRET) {
    throw new ConfigurationError('Voice assistant is not configured - LIVEKIT_URL, LIVEKIT_API_KEY and LIVEKIT_API_SECRET must all be set.');
  }
  return { url: env.LIVEKIT_URL, apiKey: env.LIVEKIT_API_KEY, apiSecret: env.LIVEKIT_API_SECRET };
}

/**
 * One room per call, named after the VoiceSession it belongs to - matches
 * the one-VoiceSession-per-conversation model the rest of the voice schema
 * already assumes, and guarantees explicit dispatch always fires (LiveKit
 * only honors dispatch on a room's first creation; a fresh room name every
 * call means there is no existing-room case to worry about).
 */
function roomNameFor(sessionId: string): string {
  return `voice-${sessionId}`;
}

export async function createLiveKitVoiceSession(sessionId: string, callSource: VoiceCallSource): Promise<LiveKitVoiceCredentials> {
  const { url, apiKey, apiSecret } = requireLiveKitConfig();
  const roomName = roomNameFor(sessionId);

  const accessToken = new AccessToken(apiKey, apiSecret, {
    identity: `visitor-${sessionId}`,
    ttl: '10m',
  });
  accessToken.addGrant({ roomJoin: true, room: roomName, canPublish: true, canSubscribe: true });

  let token: string;
  try {
    token = await accessToken.toJwt();
  } catch (error) {
    log.error('failed to sign LiveKit access token', { detail: error instanceof Error ? error.message : String(error) });
    throw new ConfigurationError('Could not create the voice connection.');
  }

  try {
    const dispatchClient = new AgentDispatchClient(url, apiKey, apiSecret);
    await dispatchClient.createDispatch(roomName, AGENT_NAME, {
      metadata: JSON.stringify({ instructions: buildVoiceSystemPrompt(callSource), callSource }),
    });
  } catch (error) {
    log.error('failed to dispatch the voice agent', { roomName, detail: error instanceof Error ? error.message : String(error) });
    throw new ConfigurationError('The voice provider is temporarily unavailable.');
  }

  log.info('livekit voice session created', { roomName, callSource });

  return { url, token, roomName };
}
