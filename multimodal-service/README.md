# CivicAI Multimodal Service (`multimodal-service/`)

Isolated Python FastAPI sidecar for **AJ HACK – VEZILKA (Dec 12–13, 2026)** providing:
- `POST /ocr` — Macedonian Cyrillic document OCR (**PaddleOCR**)
- `POST /asr` — Macedonian speech-to-text (**Whisper / Moonshine**)
- `POST /tts` — Macedonian text-to-speech (**OmniVoice**)
- `GET /health` — Service readiness & active mode

## Quick Start (using `uv`)

```bash
cd multimodal-service
cp .env.example .env
uv sync --extra dev
uv run uvicorn app.main:app --reload --port 8000
```

## Run Tests

```bash
cd multimodal-service
uv run pytest
```

## Dec 12 VEZILKA Cutover

Update `multimodal-service/.env`:
```dotenv
MULTIMODAL_MODE=remote
VEZILKA_OCR_URL=<VEZILKA_PADDLEOCR_ENDPOINT>
VEZILKA_ASR_URL=<VEZILKA_ASR_ENDPOINT>
VEZILKA_TTS_URL=<VEZILKA_OMNIVOICE_ENDPOINT>
VEZILKA_API_KEY=<VEZILKA_API_KEY>
```
