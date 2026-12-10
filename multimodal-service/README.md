# CivicAI Multimodal Service (`multimodal-service/`)

Isolated Python FastAPI sidecar for **AJ HACK – VEZILKA (Dec 12–13, 2026)** providing:
- `POST /ocr` — Macedonian Cyrillic document OCR (**PaddleOCR**, images and PDF pages)
- `POST /asr` — Macedonian speech-to-text (**VEZILKA Moonshine** by default, local mode)
- `POST /tts` — Macedonian text-to-speech (**OmniVoice** in remote mode; silent mock audio locally)
- `GET /health` — Service readiness & active mode

The frontend talks to this service at `VITE_MULTIMODAL_URL` (default `http://localhost:8000`, set it in the repo-root `.env`). The chat disables the mic/upload/TTS controls when `GET /health` is unreachable.

## Quick Start (using `uv`)

Mock mode (default, no model downloads — canned responses for UI testing):

```bash
cd multimodal-service
cp .env.example .env
uv sync --extra dev
uv run uvicorn app.main:app --reload --port 8000
```

Local mode (real on-device models; downloads VEZILKA ASR weights from Hugging Face on first use):

```bash
uv sync --extra dev --extra local
grep -E '^MULTIMODAL_MODE=' .env   # set MULTIMODAL_MODE=local
uv run uvicorn app.main:app --reload --port 8000
```

## Local ASR models (`MULTIMODAL_MODE=local`)

Selection via `ASR_ENGINE` in `.env`, choosing among the Macedonian ASR models published at [huggingface.co/vezilka-ai](https://huggingface.co/vezilka-ai):

| `ASR_ENGINE` | Model | Notes |
|---|---|---|
| `moonshine` (default) | `vezilka-ai/vezilka-moonshine-base-mk` | 61.5M params, Apache 2.0, CPU-friendly; `MOONSHINE_MODEL` can point at `vezilka-ai/vezilka-moonshine-tiny-mk-lr5e-4` (27.1M) instead |
| `vezilka-whisper` | `vezilka-ai/vezilka-whisper-large-v3-turbo-mk-lora` on `openai/whisper-large-v3-turbo` | Most accurate VEZILKA ASR model (WER 4.51); ~809M params, CC BY-NC |
| `whisper` | faster-whisper `WHISPER_MODEL` (default `small`) | Generic fallback, no VEZILKA fine-tune |

There is **no TTS model in the vezilka-ai org**, so local mode returns a short silent WAV for `/tts`; real speech comes from the remote OmniVoice endpoint below.

## Run Tests

```bash
cd multimodal-service
uv run --extra dev pytest
```

## Dec 12 VEZILKA Cutover

## Dec 12 VEZILKA Cutover

Update `multimodal-service/.env`:
```dotenv
MULTIMODAL_MODE=remote
VEZILKA_OCR_URL=<VEZILKA_PADDLEOCR_ENDPOINT>
VEZILKA_ASR_URL=<VEZILKA_ASR_ENDPOINT>
VEZILKA_TTS_URL=<VEZILKA_OMNIVOICE_ENDPOINT>
VEZILKA_API_KEY=<VEZILKA_API_KEY>
```
