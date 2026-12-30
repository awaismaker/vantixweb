# Vantage Voice Agent

A standalone LiveKit Agents worker that bridges the Vantage voice widget to an AI backend - either Gemini Live (`AGENT_PROVIDER=gemini`, the default) or a fully local Ollama + faster-whisper + Piper pipeline (`AGENT_PROVIDER=local`, **in progress, not yet confirmed working**). This is **not** part of the Next.js app and is **not** deployed the same way - it's a separate, long-running Node.js process that connects to LiveKit as a worker and gets job-dispatched into a room per call.

## AI backend: Gemini vs local

`agent/src/agent.ts` builds one of two `AgentSession` shapes depending on `AGENT_PROVIDER`:

- **`gemini`** (default) - a single Gemini `RealtimeModel` doing STT/reasoning/TTS/VAD internally. This is the previously-verified path; see project history for its current status (blocked on a Google-side Live API access grant, not a code issue).
- **`local`** - the classic STT → LLM → TTS pipeline: `@livekit/agents-plugin-openai`'s `STT`/`LLM`/`TTS` clients, each pointed at a local server via `baseURL` instead of OpenAI's own endpoints (Ollama for the LLM, `whisper_server.py` for STT, `piper_server.py` for TTS). VAD/turn-detection is left unset so `AgentSession` auto-provisions its bundled local Silero VAD. The `STT` client is constructed with `useRealtime: false` - without it, the plugin defaults to OpenAI's realtime (WebSocket) transcription protocol, which `whisper_server.py` doesn't implement (confirmed the hard way: a 403 on every dispatch until this was set).

**The `local` path is built and verified at the code/wiring level:** a full dispatch into a real LiveKit room constructs the Whisper/Ollama/Piper clients and runs with zero errors, and the LLM turn itself was verified against the real Ollama model via `@livekit/agents`' built-in `session.run({userInput})` testing API (see `docs/API_PYTHON` equivalent for JS - text in/out, no room needed) - a full pricing question correctly triggered "no fixed price, let me collect details" instead of inventing a number, and a follow-up question about an unconfirmed capability correctly triggered "let me check with the team" instead of a false yes/no. What has **not** been verified yet is a real microphone-to-speaker round trip through a live room (that needs an actual browser or a synthetic audio-publishing harness, neither built yet).

See the root project's voice architecture for how this fits in: `src/lib/voice/livekit-gemini-provider.ts` (browser side) and `src/server/voice/livekit/livekit-session.service.ts` (mints tokens + dispatches this agent). Neither of those files, nor the frontend, know or care which `AGENT_PROVIDER` is active - that's decided entirely inside this package.

## Business knowledge (local mode only)

`agent/src/business-knowledge.ts` is the one place that holds what the local pipeline's LLM (Ollama) knows about Vantage Studio - company info, confirmed services, pricing/packages, FAQs, when to offer a custom quote, and what to collect from a prospective customer. It's plain data with one render function (`renderBusinessKnowledgeForPrompt`); nothing about the business is hardcoded anywhere else. Edit that file directly to change what the assistant knows and says - no other code needs to change.

It ships with only what's already established elsewhere in this codebase (the company name and the website categories already in the real Gemini system prompt) - pricing, packages, and a few capabilities (SaaS apps, dashboards, backend-only work, maintenance plans) are deliberately left as null/TODO rather than invented. Until real pricing exists, the rendered prompt explicitly tells the model to say pricing depends on scope and collect details instead of naming a number; for the not-yet-confirmed capabilities, it's told to say "let me check with the team" rather than guessing yes or no. Both rules were verified against the real 3B model, not just written down - see the wiring history for the exact test transcript.

The Gemini path does not read this file at all - `buildGeminiSession` is untouched, so Gemini's behavior is exactly what it was before.

## Local development

```bash
cd agent
npm install
cp .env.example .env.local   # fill in LIVEKIT_URL / LIVEKIT_API_KEY / LIVEKIT_API_SECRET / GOOGLE_API_KEY
npm run dev
```

`npm run dev` runs `tsx src/agent.ts dev` - the LiveKit Agents CLI's development mode built into `@livekit/agents` itself. Confirmed working (with no credentials set, it fails with a clear `MissingCredentialsError` rather than crashing - exactly what you want to see before adding real ones). Note: as of `@livekit/agents@1.6.2` this prints `dev mode is deprecated and will be removed in a future release; use 'lk agent dev' instead` - both work today; prefer `lk agent dev` (from the separate [`lk` CLI](https://docs.livekit.io/reference/developer-tools/livekit-cli/)) once you have it installed, since it's what LiveKit is steering toward.

Once `.env.local` has real values, run it and confirm it can actually receive a job, either:

- Start the Next.js app with `VOICE_PROVIDER=livekit-gemini` set and open the voice widget, or
- Use the LiveKit Cloud dashboard / `lk room create` + `lk dispatch create --agent-name vantage-voice-agent --room <name>` to dispatch it into a room manually, without touching the website at all.

A successful run logs the worker registering with LiveKit, then (once dispatched) joining a room and starting a Gemini Live session.

## Environment variables

| Variable | Required | Notes |
|---|---|---|
| `LIVEKIT_URL` | yes | Same LiveKit Cloud project as the Next.js app's `LIVEKIT_URL`. |
| `LIVEKIT_API_KEY` / `LIVEKIT_API_SECRET` | yes | Same project's credentials. |
| `AGENT_PROVIDER` | no | `gemini` (default) or `local`. |
| `GOOGLE_API_KEY` | when `AGENT_PROVIDER=gemini` | Gemini API key. Read directly by `@livekit/agents-plugin-google`'s `RealtimeModel` if not passed explicitly. |
| `GEMINI_LIVE_MODEL` | no | Defaults to `gemini-3.1-flash-live-preview` - confirmed working against this project's `GOOGLE_API_KEY` via a minimal `ai.live.connect()` access check. |
| `GEMINI_LIVE_VOICE` | no | Defaults to `Puck`. |
| `OLLAMA_BASE_URL` | no | Defaults to `http://localhost:11434/v1`, Ollama's standard OpenAI-compatible address. |
| `OLLAMA_MODEL` | when `AGENT_PROVIDER=local` | No default - whatever model you've pulled with `ollama pull`. |
| `WHISPER_BASE_URL` | when `AGENT_PROVIDER=local` | A local faster-whisper server exposing `/v1/audio/transcriptions`. No default. |
| `PIPER_BASE_URL` | when `AGENT_PROVIDER=local` | A local Piper server exposing `/v1/audio/speech`. No default. |
| `LOCAL_AI_API_KEY` | no | Not a credential - a placeholder string the OpenAI Node SDK requires to construct a client. Local servers don't check it; defaults to `not-needed` in code if unset. |

None of these are read from the root Next.js app's `.env.local` - this process has its own environment (`agent/.env.local` locally; real env vars in whatever runs it in production).

## Production deployment (LiveKit Cloud managed hosting)

```bash
cd agent
lk cloud auth                 # once, authenticates the CLI with your LiveKit Cloud account
lk agent create               # first deploy: registers the agent, builds from Dockerfile, deploys
```

For subsequent deploys after code changes:

```bash
lk agent deploy
```

For config-only changes (env vars, scaling):

```bash
lk agent update
```

`lk agent create` will prompt for (or generate) a `livekit.toml` in this directory describing the deployment - that file is intentionally not hand-authored here, since its exact schema is owned by the CLI version you have installed. Set the agent's environment variables (the table above) through the LiveKit Cloud dashboard or `lk agent update --secret KEY=VALUE` - never commit them.

## Why a separate package

LiveKit Agents workers are long-running processes that hold an authenticated connection to LiveKit and wait for dispatched jobs - structurally incompatible with a Next.js serverless API route. Keeping it here as its own `package.json` means it can be deployed, scaled, and versioned independently of the website, while the Next.js app only ever talks to it indirectly (via LiveKit room dispatch), never by importing this code.
