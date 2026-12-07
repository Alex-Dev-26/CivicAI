from __future__ import annotations

from fastapi import Depends, FastAPI, File, HTTPException, Response, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from app.config import Settings, get_settings
from app.providers import build_providers

ALLOWED_IMAGE_EXTENSIONS = {".png", ".jpg", ".jpeg", ".webp", ".pdf"}
ALLOWED_AUDIO_EXTENSIONS = {".webm", ".wav", ".mp3", ".ogg", ".m4a"}


class OcrResponse(BaseModel):
    text: str
    confidence: float
    engine: str


class AsrResponse(BaseModel):
    text: str
    language: str
    engine: str


class TtsRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=2000)


def _has_allowed_extension(filename: str | None, allowed: set[str]) -> bool:
    if not filename:
        return False
    lower = filename.lower()
    return any(lower.endswith(ext) for ext in allowed)


async def _read_validated_upload(
    file: UploadFile,
    allowed_extensions: set[str],
    max_bytes: int,
    kind_label: str,
) -> tuple[bytes, str, str]:
    if not _has_allowed_extension(file.filename, allowed_extensions):
        raise HTTPException(
            status_code=400,
            detail=f"Неподдржан формат за {kind_label}. Дозволени: {', '.join(sorted(allowed_extensions))}",
        )
    content = await file.read()
    if not content:
        raise HTTPException(status_code=400, detail="Прикачената датотека е празна.")
    if len(content) > max_bytes:
        raise HTTPException(status_code=413, detail="Датотеката ја надминува максималната дозволена големина.")
    return content, file.filename or "upload", file.content_type or "application/octet-stream"


def create_app(settings: Settings | None = None) -> FastAPI:
    cfg = settings or get_settings()
    app = FastAPI(
        title="CivicAI Multimodal Service",
        version="0.1.0",
        description="Isolated OCR (PaddleOCR), ASR (Whisper/Moonshine), and TTS (OmniVoice) sidecar.",
    )
    app.add_middleware(
        CORSMiddleware,
        allow_origins=cfg.cors_origins_list,
        allow_credentials=False,
        allow_methods=["GET", "POST", "OPTIONS"],
        allow_headers=["*"],
    )

    ocr_provider, asr_provider, tts_provider = build_providers(cfg)

    @app.get("/health")
    async def health(current_settings: Settings = Depends(lambda: cfg)) -> dict[str, object]:
        return {
            "status": "ok",
            "mode": current_settings.multimodal_mode,
            "capabilities": ["ocr", "asr", "tts"],
        }

    @app.post("/ocr", response_model=OcrResponse)
    async def ocr_endpoint(file: UploadFile = File(...)) -> OcrResponse:
        content, filename, content_type = await _read_validated_upload(
            file, ALLOWED_IMAGE_EXTENSIONS, cfg.max_upload_bytes, "документ"
        )
        result = await ocr_provider.extract_text(content, filename, content_type)
        return OcrResponse(text=result.text, confidence=result.confidence, engine=result.engine)

    @app.post("/asr", response_model=AsrResponse)
    async def asr_endpoint(file: UploadFile = File(...)) -> AsrResponse:
        content, filename, content_type = await _read_validated_upload(
            file, ALLOWED_AUDIO_EXTENSIONS, cfg.max_upload_bytes, "аудио"
        )
        result = await asr_provider.transcribe(content, filename, content_type)
        return AsrResponse(text=result.text, language=result.language, engine=result.engine)

    @app.post("/tts")
    async def tts_endpoint(body: TtsRequest) -> Response:
        cleaned = body.text.strip()
        if not cleaned:
            raise HTTPException(status_code=422, detail="Текстот за говор не смее да биде празен.")
        result = await tts_provider.synthesize(cleaned)
        return Response(
            content=result.audio_bytes,
            media_type=result.content_type,
            headers={"X-Multimodal-Engine": result.engine},
        )

    return app


app = create_app()
