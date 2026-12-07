from __future__ import annotations

import io
import struct
import wave
from dataclasses import dataclass
from typing import Protocol

import httpx
from fastapi import HTTPException

from app.config import Settings


@dataclass(frozen=True)
class OcrResult:
    text: str
    confidence: float
    engine: str


@dataclass(frozen=True)
class AsrResult:
    text: str
    language: str
    engine: str


@dataclass(frozen=True)
class TtsResult:
    audio_bytes: bytes
    content_type: str
    engine: str


class OcrProvider(Protocol):
    async def extract_text(self, content: bytes, filename: str, content_type: str) -> OcrResult: ...


class AsrProvider(Protocol):
    async def transcribe(self, content: bytes, filename: str, content_type: str) -> AsrResult: ...


class TtsProvider(Protocol):
    async def synthesize(self, text: str) -> TtsResult: ...


def _auth_headers(settings: Settings) -> dict[str, str]:
    if settings.vezilka_api_key:
        return {"Authorization": f"Bearer {settings.vezilka_api_key}"}
    return {}


class MockOcrProvider:
    async def extract_text(self, content: bytes, filename: str, content_type: str) -> OcrResult:
        return OcrResult(
            text="Барање за издавање на лична карта — Ве молиме наведете ги потребните документи.",
            confidence=0.98,
            engine="paddleocr-mock",
        )


class MockAsrProvider:
    async def transcribe(self, content: bytes, filename: str, content_type: str) -> AsrResult:
        return AsrResult(
            text="Кои документи ми се потребни за пријавување на новороденче?",
            language="mk",
            engine="whisper-mock",
        )


class MockTtsProvider:
    async def synthesize(self, text: str) -> TtsResult:
        # Generate a valid 0.25s silent 16kHz mono PCM WAV so browsers can play/test audio cleanly.
        buf = io.BytesIO()
        sample_rate = 16000
        num_frames = sample_rate // 4
        with wave.open(buf, "wb") as wf:
            wf.setnchannels(1)
            wf.setsampwidth(2)
            wf.setframerate(sample_rate)
            wf.writeframes(struct.pack("<" + "h" * num_frames, *([0] * num_frames)))
        return TtsResult(audio_bytes=buf.getvalue(), content_type="audio/wav", engine="omnivoice-mock")


class RemoteOcrProvider:
    def __init__(self, settings: Settings) -> None:
        self._settings = settings

    async def extract_text(self, content: bytes, filename: str, content_type: str) -> OcrResult:
        if not self._settings.vezilka_ocr_url:
            raise HTTPException(status_code=503, detail="VEZILKA_OCR_URL не е конфигуриран.")
        async with httpx.AsyncClient(timeout=self._settings.request_timeout_seconds) as client:
            resp = await client.post(
                self._settings.vezilka_ocr_url,
                headers=_auth_headers(self._settings),
                files={"file": (filename, content, content_type)},
                data={"lang": self._settings.ocr_lang},
            )
        if resp.status_code >= 400:
            raise HTTPException(status_code=502, detail="Грешка од надворешниот OCR сервис.")
        payload = resp.json()
        return OcrResult(
            text=str(payload.get("text", "")).strip(),
            confidence=float(payload.get("confidence", 0.0)),
            engine=str(payload.get("engine", "paddleocr-vezilka")),
        )


class RemoteAsrProvider:
    def __init__(self, settings: Settings) -> None:
        self._settings = settings

    async def transcribe(self, content: bytes, filename: str, content_type: str) -> AsrResult:
        if not self._settings.vezilka_asr_url:
            raise HTTPException(status_code=503, detail="VEZILKA_ASR_URL не е конфигуриран.")
        async with httpx.AsyncClient(timeout=self._settings.request_timeout_seconds) as client:
            resp = await client.post(
                self._settings.vezilka_asr_url,
                headers=_auth_headers(self._settings),
                files={"file": (filename, content, content_type)},
                data={"language": "mk"},
            )
        if resp.status_code >= 400:
            raise HTTPException(status_code=502, detail="Грешка од надворешниот ASR сервис.")
        payload = resp.json()
        return AsrResult(
            text=str(payload.get("text", "")).strip(),
            language=str(payload.get("language", "mk")),
            engine=str(payload.get("engine", "vezilka-asr")),
        )


class RemoteTtsProvider:
    def __init__(self, settings: Settings) -> None:
        self._settings = settings

    async def synthesize(self, text: str) -> TtsResult:
        if not self._settings.vezilka_tts_url:
            raise HTTPException(status_code=503, detail="VEZILKA_TTS_URL не е конфигуриран.")
        async with httpx.AsyncClient(timeout=self._settings.request_timeout_seconds) as client:
            resp = await client.post(
                self._settings.vezilka_tts_url,
                headers=_auth_headers(self._settings),
                json={"text": text, "language": "mk"},
            )
        if resp.status_code >= 400:
            raise HTTPException(status_code=502, detail="Грешка од надворешниот TTS сервис.")
        content_type = resp.headers.get("content-type", "audio/wav")
        return TtsResult(audio_bytes=resp.content, content_type=content_type, engine="omnivoice-vezilka")


class LocalPaddleOcrProvider:
    def __init__(self, settings: Settings) -> None:
        self._settings = settings
        self._ocr = None

    def _get_ocr(self):
        if self._ocr is None:
            try:
                from paddleocr import PaddleOCR  # type: ignore[import-not-found]
            except ImportError as exc:
                raise HTTPException(
                    status_code=503,
                    detail="Локалниот PaddleOCR не е инсталиран (инсталирајте со optional dependency [local]).",
                ) from exc
            self._ocr = PaddleOCR(use_angle_cls=True, lang=self._settings.ocr_lang)
        return self._ocr

    async def extract_text(self, content: bytes, filename: str, content_type: str) -> OcrResult:
        try:
            import numpy as np  # type: ignore[import-not-found]
            from PIL import Image  # type: ignore[import-not-found]
        except ImportError as exc:
            raise HTTPException(
                status_code=503,
                detail="Недостасуваат pillow/numpy за локален OCR.",
            ) from exc

        ocr = self._get_ocr()
        image = Image.open(io.BytesIO(content)).convert("RGB")
        result = ocr.ocr(np.array(image), cls=True)
        lines: list[str] = []
        scores: list[float] = []
        for page in result or []:
            for entry in page or []:
                if len(entry) >= 2 and isinstance(entry[1], (list, tuple)) and len(entry[1]) >= 2:
                    lines.append(str(entry[1][0]))
                    scores.append(float(entry[1][1]))
        avg_conf = sum(scores) / len(scores) if scores else 0.0
        return OcrResult(text="\n".join(lines).strip(), confidence=round(avg_conf, 4), engine="paddleocr-local")


class LocalWhisperAsrProvider:
    def __init__(self, settings: Settings) -> None:
        self._settings = settings
        self._model = None

    def _get_model(self):
        if self._model is None:
            try:
                from faster_whisper import WhisperModel  # type: ignore[import-not-found]
            except ImportError as exc:
                raise HTTPException(
                    status_code=503,
                    detail="Локалниот faster-whisper не е инсталиран (инсталирајте со optional dependency [local]).",
                ) from exc
            self._model = WhisperModel(self._settings.whisper_model, device="auto", compute_type="int8")
        return self._model

    async def transcribe(self, content: bytes, filename: str, content_type: str) -> AsrResult:
        model = self._get_model()
        segments, _info = model.transcribe(io.BytesIO(content), language="mk")
        text = " ".join(seg.text.strip() for seg in segments if seg.text.strip()).strip()
        return AsrResult(text=text, language="mk", engine="faster-whisper-local")


def build_providers(settings: Settings) -> tuple[OcrProvider, AsrProvider, TtsProvider]:
    if settings.multimodal_mode == "remote":
        return RemoteOcrProvider(settings), RemoteAsrProvider(settings), RemoteTtsProvider(settings)
    if settings.multimodal_mode == "local":
        return LocalPaddleOcrProvider(settings), LocalWhisperAsrProvider(settings), MockTtsProvider()
    return MockOcrProvider(), MockAsrProvider(), MockTtsProvider()
