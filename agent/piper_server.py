"""Minimal local text-to-speech server.

A small standalone FastAPI app directly on top of the `piper-tts` library
(not a third-party "OpenAI-compatible Piper server" wrapper - after the
faster-whisper-server lesson, i.e. a broken wrapper around a working
library, this repeats the same fix: use the real library directly). Exposes
exactly the one OpenAI-compatible endpoint agent/src/agent.ts's local
pipeline needs.

Run (from the `agent/` directory):
    whisper-env/Scripts/python.exe piper_server.py

Then point PIPER_BASE_URL at http://localhost:8001/v1 in agent/.env.local.
Not yet wired into agent.ts - this is a standalone test server only.
"""

import io
import os
import time
import wave

import uvicorn
from fastapi import FastAPI
from fastapi.responses import Response
from pydantic import BaseModel
from piper import PiperVoice

# TEMP DIAGNOSTIC (investigating: real-browser call connects, mic is live,
# but no AI voice ever comes back - need ground truth on whether Piper is
# ever actually asked to synthesize a reply, and what it returns). Remove
# once root cause is confirmed and fixed.
def diag(step: str, **context) -> None:
    print(f"[piper-diag] {step} {context}", flush=True)

VOICE_MODEL_PATH = os.environ.get(
    "PIPER_VOICE_MODEL",
    os.path.join(os.path.dirname(__file__), "voices", "en_US-lessac-medium.onnx"),
)

app = FastAPI(title="local-piper-tts")

_voice: PiperVoice | None = None


def get_voice() -> PiperVoice:
    """Loads the voice model on the first request only - never at import/startup time."""
    global _voice
    if _voice is None:
        _voice = PiperVoice.load(VOICE_MODEL_PATH)
    return _voice


class SpeechRequest(BaseModel):
    model: str = "tts-1"
    input: str
    voice: str = "alloy"
    response_format: str = "wav"
    speed: float = 1.0


@app.get("/health")
def health():
    return {"status": "ok", "voice_model": os.path.basename(VOICE_MODEL_PATH), "loaded": _voice is not None}


@app.post("/v1/audio/speech")
def create_speech(req: SpeechRequest):
    """The one endpoint @livekit/agents-plugin-openai's TTS client calls.
    `model`/`voice`/`speed` are accepted (the OpenAI client always sends
    them) but not mapped to anything - this server only ever speaks with
    the one local voice it was started with. Returns a real WAV file.
    """
    diag("request:received", input=repr(req.input), voice=req.voice, speed=req.speed)
    started_at = time.monotonic()
    try:
        voice = get_voice()
        buffer = io.BytesIO()
        with wave.open(buffer, "wb") as wav_file:
            voice.synthesize_wav(req.input, wav_file)
        audio_bytes = buffer.getvalue()
    except Exception as error:
        diag("request:FAILED", durationMs=round((time.monotonic() - started_at) * 1000, 1), error=repr(error))
        raise

    with wave.open(io.BytesIO(audio_bytes), "rb") as check:
        audio_duration_sec = check.getnframes() / check.getframerate()

    diag(
        "request:completed",
        durationMs=round((time.monotonic() - started_at) * 1000, 1),
        outputBytes=len(audio_bytes),
        audioDurationSec=round(audio_duration_sec, 3),
        httpStatus=200,
    )
    return Response(content=audio_bytes, media_type="audio/wav")


if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8001)
