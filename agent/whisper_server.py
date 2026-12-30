"""Minimal local speech-to-text server.

Not the faster-whisper-server package (broken as published on PyPI - crashes
at import time trying to read a pyproject.toml the wheel never ships). This
is a small standalone FastAPI app directly on top of the `faster-whisper`
library itself, which installed and works correctly. Exposes exactly the one
OpenAI-compatible endpoint agent/src/agent.ts's local pipeline needs.

Run (from the `agent/` directory):
    whisper-env/Scripts/python.exe whisper_server.py

Then point WHISPER_BASE_URL at http://localhost:8000/v1 in agent/.env.local.
"""

import io
import os
import time

import uvicorn
from fastapi import FastAPI, File, UploadFile
from faster_whisper import WhisperModel

# TEMP DIAGNOSTIC (investigating: real-browser call connects, mic is live,
# but no AI voice ever comes back - need ground truth on whether Whisper is
# even receiving real microphone audio). Remove once root cause is confirmed
# and fixed.
def diag(step: str, **context) -> None:
    print(f"[whisper-diag] {step} {context}", flush=True)

MODEL_SIZE = os.environ.get("WHISPER_MODEL", "base.en")
DEVICE = os.environ.get("WHISPER_DEVICE", "cpu")
COMPUTE_TYPE = os.environ.get("WHISPER_COMPUTE_TYPE", "int8")

app = FastAPI(title="local-whisper-stt")

_model: WhisperModel | None = None


def get_model() -> WhisperModel:
    """Loads (and, on the very first call only, downloads from the Hugging
    Face Hub) the model - never at import/startup time, only once a real
    transcription request actually needs it."""
    global _model
    if _model is None:
        _model = WhisperModel(MODEL_SIZE, device=DEVICE, compute_type=COMPUTE_TYPE)
    return _model


@app.get("/health")
def health():
    return {"status": "ok", "model": MODEL_SIZE, "device": DEVICE, "compute_type": COMPUTE_TYPE}


@app.post("/v1/audio/transcriptions")
async def create_transcription(file: UploadFile = File(...), model: str = "whisper-1"):
    """The one endpoint @livekit/agents-plugin-openai's STT client calls.
    `model` is accepted (the OpenAI client always sends it) but ignored -
    this server only ever runs the one local model it was started with.
    Response shape matches OpenAI's default (response_format="json"):
    a single `text` field - the only field the plugin reads.
    """
    audio_bytes = await file.read()
    diag("request:received", audio_bytes=len(audio_bytes), filename=file.filename, content_type=file.content_type)
    started_at = time.monotonic()
    try:
        segments, info = get_model().transcribe(io.BytesIO(audio_bytes))
        segments = list(segments)
    except Exception as error:
        diag("request:FAILED", durationMs=round((time.monotonic() - started_at) * 1000, 1), error=repr(error))
        raise
    text = "".join(segment.text for segment in segments).strip()
    diag(
        "request:completed",
        durationMs=round((time.monotonic() - started_at) * 1000, 1),
        audioDurationSec=round(getattr(info, "duration", 0.0), 3),
        transcript=repr(text),
        isEmpty=text == "",
    )
    return {"text": text}


if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)
