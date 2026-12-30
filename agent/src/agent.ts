import 'dotenv/config';
import { fileURLToPath } from 'node:url';
import { cli, defineAgent, WorkerOptions, voice, AgentSessionEventTypes, type JobContext } from '@livekit/agents';
import { RoomEvent } from '@livekit/rtc-node';
import { OpenAI } from 'openai';
import * as google from '@livekit/agents-plugin-google';
import * as openai from '@livekit/agents-plugin-openai';
import { BUSINESS_KNOWLEDGE, renderBusinessKnowledgeForPrompt } from './business-knowledge.js';

/**
 * TEMP DIAGNOSTIC (investigating: browser connects, mic is live, LiveKit
 * room reaches "connected" - but no AI voice ever comes back). Traces every
 * stage of the agent-side pipeline: room join, receiving the visitor's mic
 * track, STT/LLM/TTS progress via AgentSession's own events, and publishing
 * a reply track. Remove once root cause is confirmed and fixed.
 */
function diag(step: string, context?: Record<string, unknown>): void {
  console.log(`[agent-diag] ${step}`, context ?? '');
}

/**
 * TEMP DIAGNOSTIC (investigating: Whisper produces a transcript, but Ollama
 * never produces a response). Wraps the exact `fetch` the OpenAI Node SDK
 * uses for every LLM HTTP call, so the real request/response - not just the
 * session-level events @livekit/agents already reports - is visible: when
 * the request actually starts, the model/endpoint/prompt size sent, how long
 * the server took to respond, and how long the streamed body took to finish.
 * The response's stream body is piped through a pass-through TransformStream
 * purely to measure it - every byte still reaches the real caller unchanged.
 * Remove once root cause is confirmed and fixed.
 */
function createDiagnosticFetch(label: string, baseFetch: typeof fetch): typeof fetch {
  return async (input, init) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
    const method = init?.method ?? 'GET';

    let bodyInfo: Record<string, unknown> = {};
    if (typeof init?.body === 'string') {
      try {
        const parsed = JSON.parse(init.body) as { model?: string; stream?: boolean; messages?: Array<{ content?: string }> };
        const promptChars = (parsed.messages ?? []).reduce((sum, m) => sum + (m.content?.length ?? 0), 0);
        bodyInfo = { model: parsed.model, stream: parsed.stream, messageCount: parsed.messages?.length, approxPromptChars: promptChars };
      } catch {
        bodyInfo = { bodyBytes: init.body.length };
      }
    }

    diag(`${label}:request:started`, { url, method, ...bodyInfo });
    const startedAt = Date.now();

    let response: Response;
    try {
      response = await baseFetch(input, init);
    } catch (error) {
      diag(`${label}:request:FAILED (network/exception, before any HTTP response)`, {
        url,
        durationMs: Date.now() - startedAt,
        error: error instanceof Error ? { name: error.name, message: error.message } : String(error),
      });
      throw error;
    }

    diag(`${label}:response:received`, { url, status: response.status, ok: response.ok, durationMs: Date.now() - startedAt });

    if (!response.body) return response;

    let totalBytes = 0;
    let chunkCount = 0;
    const requestStartedAt = startedAt;
    const passthrough = new TransformStream<Uint8Array, Uint8Array>({
      transform(chunk, controller) {
        totalBytes += chunk.byteLength;
        chunkCount += 1;
        controller.enqueue(chunk);
      },
      flush() {
        diag(`${label}:stream:ended`, { url, totalBytes, chunkCount, totalDurationMs: Date.now() - requestStartedAt });
      },
    });

    return new Response(response.body.pipeThrough(passthrough), {
      status: response.status,
      statusText: response.statusText,
      headers: response.headers,
    });
  };
}

/**
 * Must exactly match the `agentName` passed to `AgentDispatchClient.createDispatch()`
 * in the Next.js app (src/server/voice/livekit/livekit-session.service.ts) - that name
 * is how a dispatched job finds this worker. The two projects are deployed and versioned
 * separately, so this is a literal string on both sides, not a shared import.
 */
export const AGENT_NAME = 'vantage-voice-agent';

/**
 * Which AI backend this worker runs. 'gemini' (default) is the working,
 * previously-verified path - see the standalone-SDK/plugin investigation in
 * project history for why it's currently blocked on a Google-side access
 * grant, not a code issue. 'local' is the in-progress Ollama + faster-whisper
 * + Piper pipeline being prepared here; it is NOT confirmed working yet (no
 * local servers have been started or tested against it).
 */
type AgentProvider = 'gemini' | 'local';
const AGENT_PROVIDER: AgentProvider = process.env.AGENT_PROVIDER === 'local' ? 'local' : 'gemini';

/**
 * Gemini Live model/voice. Not secrets - overridable via env the same way
 * OPENAI_REALTIME_MODEL/OPENAI_REALTIME_VOICE are on the Next.js side, but this
 * process has its own environment (see .env.example), so plain `process.env` is
 * enough - there is no shared env-validation module across the two deployables.
 */
const GEMINI_LIVE_MODEL = process.env.GEMINI_LIVE_MODEL ?? 'gemini-3.1-flash-live-preview';
const GEMINI_LIVE_VOICE = process.env.GEMINI_LIVE_VOICE ?? 'Puck';

/**
 * The local STT -> LLM -> TTS pipeline's endpoints. None of these have
 * defaults except OLLAMA_BASE_URL (a well-known localhost convention, not a
 * secret) - the others are left unset on purpose until a real local server is
 * actually running at that address; see buildLocalSession's validation below.
 */
const OLLAMA_BASE_URL = process.env.OLLAMA_BASE_URL ?? 'http://localhost:11434/v1';
const OLLAMA_MODEL = process.env.OLLAMA_MODEL;
const WHISPER_BASE_URL = process.env.WHISPER_BASE_URL;
const PIPER_BASE_URL = process.env.PIPER_BASE_URL;

/**
 * NOT a credential. The `openai` Node SDK (which @livekit/agents-plugin-openai
 * wraps) refuses to construct a client at all without a non-empty `apiKey`
 * string, but Ollama/faster-whisper/Piper's OpenAI-compatible servers never
 * check it - there is nothing secret to protect here, only a required-but-
 * meaningless field. Overridable via env so even this placeholder never has
 * to be a literal in source if that ever matters to a deployment.
 */
const LOCAL_AI_PLACEHOLDER_KEY = process.env.LOCAL_AI_API_KEY ?? 'not-needed';

type DispatchMetadata = {
  instructions?: string;
  callSource?: string;
};

/**
 * The dispatch metadata set by livekit-session.service.ts's `createDispatch` call -
 * a JSON string, never structured data, since that is all `AgentDispatchClient`
 * accepts. Malformed/missing metadata falls back to a generic instruction rather
 * than throwing - a misconfigured dispatch should degrade to a generic assistant,
 * not crash the job.
 */
function parseDispatchMetadata(raw: string): DispatchMetadata {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    return typeof parsed === 'object' && parsed !== null ? (parsed as DispatchMetadata) : {};
  } catch {
    return {};
  }
}

const FALLBACK_INSTRUCTIONS = 'You are a warm, professional voice assistant for Vantage Studio, a web design and development agency. Help the visitor describe their project.';

/**
 * The working, previously-verified path: a single speech-to-speech
 * `RealtimeModel` as the session's `llm`, doing STT/reasoning/TTS/VAD
 * internally over one bidirectional stream. Unchanged from before this
 * pipeline split.
 */
function buildGeminiSession(instructions: string) {
  // `Agent` carries the persona; `RealtimeModel` also accepts `instructions`
  // directly (see its constructor options) - passed to both since the two
  // are documented as accepting the identical string and this session runs
  // the realtime model as its `llm`, not a separate STT/LLM/TTS pipeline.
  const agent = new voice.Agent({ instructions });

  const session = new voice.AgentSession({
    llm: new google.realtime.RealtimeModel({
      model: GEMINI_LIVE_MODEL,
      voice: GEMINI_LIVE_VOICE,
      instructions,
    }),
  });

  return { agent, session };
}

/**
 * The classic STT -> LLM -> TTS pipeline, for a fully local/free stack:
 * Ollama as the LLM, a local faster-whisper server as STT, a local Piper
 * server as TTS - all three reached through @livekit/agents-plugin-openai's
 * OpenAI-compatible clients pointed at local `baseURL`s instead of OpenAI's
 * own endpoints. VAD/turn-detection is deliberately left unset here so
 * `AgentSession` auto-provisions its bundled local Silero VAD - see that
 * option's doc comment in @livekit/agents' own types.
 *
 * Throws a clear, specific error naming exactly which required setting is
 * missing rather than letting a local run fail confusingly deep inside the
 * OpenAI client.
 *
 * The persona/tone/call-flow instructions (whatever the Next.js app sent via
 * dispatch metadata, or FALLBACK_INSTRUCTIONS) are combined with the business
 * knowledge in business-knowledge.ts - the same split as a real onboarding
 * doc: how to behave vs. what to actually know about the business. Only this
 * function reads business-knowledge.ts; buildGeminiSession is untouched, so
 * the Gemini path's behavior is unaffected by anything in that file.
 */
function buildLocalSession(instructions: string) {
  if (!OLLAMA_MODEL) throw new Error('AGENT_PROVIDER=local requires OLLAMA_MODEL to be set.');
  if (!WHISPER_BASE_URL) throw new Error('AGENT_PROVIDER=local requires WHISPER_BASE_URL to be set (a local faster-whisper server exposing /v1/audio/transcriptions).');
  if (!PIPER_BASE_URL) throw new Error('AGENT_PROVIDER=local requires PIPER_BASE_URL to be set (a local Piper server exposing /v1/audio/speech).');

  const fullInstructions = `${instructions}\n\n${renderBusinessKnowledgeForPrompt(BUSINESS_KNOWLEDGE)}`;
  const agent = new voice.Agent({ instructions: fullInstructions });

  // The framework's default per-call timeout (10s, see DEFAULT_API_CONNECT_OPTIONS
  // in @livekit/agents' types.ts) is tuned for cloud APIs. A CPU-only local LLM
  // needs real headroom, or every reply intermittently fails with
  // APITimeoutError. STT/TTS get a smaller but still-generous bump -
  // base.en/Piper-medium are lighter, but still slower than a cloud API on CPU.
  const localConnOptions = { maxRetry: 3, retryIntervalMs: 2000 };

  // Measured directly against this project's real system prompt (business
  // knowledge + persona, ~2,400 tokens) via a plain curl to Ollama's own
  // /api/chat, bypassing this codebase entirely: prompt evaluation alone took
  // 121s on this CPU (qwen2.5:3b, no GPU), before any output token was
  // generated - the previous 60s llmConnOptions timeout was guaranteed to
  // fire on every first turn of a conversation, independent of any code bug.
  // 180s clears that with real margin while still being a bounded wait, not
  // an unbounded hang - the UI's "Thinking..." always resolves one way or
  // the other within this window.
  const LLM_TIMEOUT_MS = 180_000;

  const session = new voice.AgentSession({
    stt: new openai.STT({
      baseURL: WHISPER_BASE_URL,
      apiKey: LOCAL_AI_PLACEHOLDER_KEY,
      model: 'whisper-1',
      // Without this, the plugin defaults to OpenAI's realtime (WebSocket)
      // transcription API - confirmed in its source (defaultSTTOptions.useRealtime
      // = true). whisper_server.py only implements the classic REST
      // /v1/audio/transcriptions endpoint, matching how this same plugin's own
      // withGroq()/withOVHcloud() factories talk to other REST-based Whisper
      // servers - same fix, same reason.
      useRealtime: false,
    }),
    llm: new openai.LLM({
      model: OLLAMA_MODEL,
      // A pre-built client (rather than baseURL/apiKey) so the diagnostic
      // fetch wrapper above sits on the exact HTTP call the LLM stage makes -
      // see createDiagnosticFetch's doc comment.
      client: new OpenAI({
        baseURL: OLLAMA_BASE_URL,
        apiKey: LOCAL_AI_PLACEHOLDER_KEY,
        maxRetries: 0,
        fetch: createDiagnosticFetch('ollama', fetch),
      }),
    }),
    tts: new openai.TTS({
      baseURL: PIPER_BASE_URL,
      apiKey: LOCAL_AI_PLACEHOLDER_KEY,
      model: 'tts-1',
      voice: 'alloy',
    }),
    connOptions: {
      sttConnOptions: { ...localConnOptions, timeoutMs: 30_000 },
      llmConnOptions: { ...localConnOptions, timeoutMs: LLM_TIMEOUT_MS },
      ttsConnOptions: { ...localConnOptions, timeoutMs: 30_000 },
    },
  });

  return { agent, session };
}

export default defineAgent({
  entry: async (ctx: JobContext) => {
    await ctx.connect();
    diag('room:connected', { roomName: ctx.room.name, localIdentity: ctx.room.localParticipant?.identity });

    ctx.room
      .on(RoomEvent.ParticipantConnected, (participant) => {
        diag('room:participantConnected', { identity: participant.identity, kind: participant.kind });
      })
      .on(RoomEvent.TrackSubscribed, (track, publication, participant) => {
        diag('room:trackSubscribed (agent received a track from the browser)', {
          fromIdentity: participant.identity,
          kind: track.kind,
          trackSid: publication.sid,
        });
      })
      .on(RoomEvent.TrackSubscriptionFailed, (trackSid, participant, reason) => {
        diag('room:trackSubscriptionFailed', { trackSid, fromIdentity: participant.identity, reason });
      })
      .on(RoomEvent.LocalTrackPublished, (publication, participant) => {
        diag('room:localTrackPublished (agent published its own audio track)', {
          identity: participant.identity,
          trackSid: publication.sid,
          kind: publication.kind,
        });
      });

    const { instructions } = parseDispatchMetadata(ctx.job.metadata ?? '');
    const resolvedInstructions = instructions ?? FALLBACK_INSTRUCTIONS;
    diag('provider:selected', { AGENT_PROVIDER });

    const { agent, session } =
      AGENT_PROVIDER === 'local' ? buildLocalSession(resolvedInstructions) : buildGeminiSession(resolvedInstructions);

    session
      .on(AgentSessionEventTypes.UserStateChanged, (event) => {
        diag('session:userStateChanged', { oldState: event.oldState, newState: event.newState });
      })
      .on(AgentSessionEventTypes.UserInputTranscribed, (event) => {
        diag('session:userInputTranscribed (STT result)', { transcript: event.transcript, isFinal: event.isFinal });
      })
      .on(AgentSessionEventTypes.AgentStateChanged, (event) => {
        diag('session:agentStateChanged', { oldState: event.oldState, newState: event.newState });
      })
      .on(AgentSessionEventTypes.ConversationItemAdded, (event) => {
        diag('session:conversationItemAdded (LLM turn produced)', { item: event.item });
      })
      .on(AgentSessionEventTypes.SpeechCreated, (event) => {
        diag('session:speechCreated (about to synthesize/play a TTS reply)', {
          source: event.source,
          userInitiated: event.userInitiated,
        });
      })
      .on(AgentSessionEventTypes.Error, (event) => {
        diag('session:ERROR - likely the exact failing stage', {
          sourceKind: event.source?.constructor?.name,
          error: event.error instanceof Error ? { name: event.error.name, message: event.error.message } : event.error,
        });
      })
      .on(AgentSessionEventTypes.MetricsCollected, (event) => {
        diag(`session:metrics (${event.metrics.type})`, event.metrics as unknown as Record<string, unknown>);
      })
      .on(AgentSessionEventTypes.Close, (event) => {
        diag('session:close', {
          reason: event.reason,
          error: event.error instanceof Error ? event.error.message : event.error,
        });
      });

    await session.start({ agent, room: ctx.room });
    diag('session:started');
  },
});

// Only run the worker when this file is executed directly (`tsx src/agent.ts dev`
// / `node dist/agent.js start`) - not when a future test harness imports the
// default export. Pattern is straight from @livekit/agents' own `cli.runApp` doc
// comment.
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  cli.runApp(
    new WorkerOptions({
      agent: import.meta.filename,
      agentName: AGENT_NAME,
      // Default is 10s (see WorkerOptions in @livekit/agents) - too tight on
      // a dev machine also running Whisper/Ollama/Piper and Next.js: a fresh
      // job process (loading @livekit/agents-plugin-openai/-google, VAD,
      // turn-detector) can take longer than that to report ready under real
      // CPU contention, and the whole job launch is aborted when it does
      // (confirmed live: "runner initialization timed out" before the agent
      // ever joined the room).
      initializeProcessTimeout: 30_000,
    }),
  );
}
