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
            # PaddleOCR 2.x has no "mk" language code; Macedonian Cyrillic uses "cyrillic".
            paddle_lang = "cyrillic" if self._settings.ocr_lang == "mk" else self._settings.ocr_lang
            self._ocr = PaddleOCR(use_angle_cls=True, lang=paddle_lang)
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
        lines: list[str] = []
        scores: list[float] = []
        for image in self._load_images(content, filename, Image):
            result = ocr.ocr(np.array(image), cls=True)
            for page in result or []:
                for entry in page or []:
                    if len(entry) >= 2 and isinstance(entry[1], (list, tuple)) and len(entry[1]) >= 2:
                        lines.append(str(entry[1][0]))
                        scores.append(float(entry[1][1]))
        avg_conf = sum(scores) / len(scores) if scores else 0.0
        return OcrResult(text="\n".join(lines).strip(), confidence=round(avg_conf, 4), engine="paddleocr-local")

    def _load_images(self, content: bytes, filename: str, image_cls) -> list:
        """Return PIL images for one upload; PDFs are rendered page by page (needs pypdfium2)."""
        if content.lstrip().startswith(b"%PDF"):
            try:
                import pypdfium2  # type: ignore[import-not-found]
            except ImportError as exc:
                raise HTTPException(
                    status_code=503,
                    detail="Локалниот PDF OCR бара pypdfium2 (инсталирајте со optional dependency [local]).",
                ) from exc
            try:
                pdf = pypdfium2.PdfDocument(content)
                return [page.render(scale=2).to_pil().convert("RGB") for page in pdf]
            except Exception as exc:
                raise HTTPException(status_code=400, detail="PDF документот не може да се прочита.") from exc
        try:
            return [image_cls.open(io.BytesIO(content)).convert("RGB")]
        except Exception as exc:
            raise HTTPException(status_code=400, detail="Сликата не може да се прочита.") from exc


def _decode_audio_16k_mono(content: bytes):
    """Decode an uploaded recording (webm/wav/mp3/ogg/m4a) to a 16 kHz mono float array for Transformers pipelines."""
    try:
        import av  # type: ignore[import-not-found]
        import numpy as np  # type: ignore[import-not-found]
    except ImportError as exc:
        raise HTTPException(
            status_code=503,
            detail="Локалниот ASR бара PyAV/numpy (инсталирајте со optional dependency [local]).",
        ) from exc
    try:
        container = av.open(io.BytesIO(content))
        stream = next(s for s in container.streams if s.type == "audio")
        resampler = av.AudioResampler(format="fltp", layout="mono", rate=16000)
        chunks: list = []
        for frame in container.decode(stream):
            for resampled in resampler.resample(frame):
                chunks.append(resampled.to_ndarray())
        container.close()
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=400, detail="Аудиото не може да се прочита.") from exc
    if not chunks:
        raise HTTPException(status_code=400, detail="Аудиото не може да се прочита.")
    # Resampled frames are (1, N) planar arrays with varying N: flatten each
    # frame to 1-D before concatenating along the time axis.
    flat_chunks = [np.asarray(chunk, dtype=np.float32).reshape(-1) for chunk in chunks]
    samples = np.concatenate(flat_chunks) if len(flat_chunks) > 1 else flat_chunks[0]
    return samples.astype(np.float32, copy=False)


def _load_moonshine_pipeline(model_id: str):
    try:
        from transformers import pipeline  # type: ignore[import-not-found]
    except ImportError as exc:
        raise HTTPException(
            status_code=503,
            detail="Локалниот Moonshine ASR бара transformers (инсталирајте со optional dependency [local]).",
        ) from exc
    return pipeline("automatic-speech-recognition", model=model_id)


def _load_vezilka_whisper_pipeline(settings: Settings):
    try:
        import torch  # type: ignore[import-not-found]
        from peft import PeftModel  # type: ignore[import-not-found]
        from transformers import WhisperForConditionalGeneration, WhisperProcessor, pipeline  # type: ignore[import-not-found]
    except ImportError as exc:
        raise HTTPException(
            status_code=503,
            detail="Локалниот VEZILKA Whisper ASR бара torch/peft/transformers (инсталирајте со optional dependency [local]).",
        ) from exc
    processor = WhisperProcessor.from_pretrained(settings.whisper_base_model)
    model = WhisperForConditionalGeneration.from_pretrained(settings.whisper_base_model, dtype=torch.float32)
    model = PeftModel.from_pretrained(model, settings.vezilka_whisper_adapter).merge_and_unload()
    return pipeline(
        "automatic-speech-recognition",
        model=model,
        tokenizer=processor.tokenizer,
        feature_extractor=processor.feature_extractor,
    )


class LocalMoonshineAsrProvider:
    """VEZILKA fine-tuned Macedonian Moonshine models from huggingface.co/vezilka-ai (default: moonshine-base-mk)."""

    def __init__(self, settings: Settings) -> None:
        self._settings = settings
        self._pipeline = None

    def _get_pipeline(self):
        if self._pipeline is None:
            self._pipeline = _load_moonshine_pipeline(self._settings.moonshine_model)
        return self._pipeline

    async def transcribe(self, content: bytes, filename: str, content_type: str) -> AsrResult:
        asr = self._get_pipeline()
        samples = _decode_audio_16k_mono(content)
        # Moonshine has no language/task tokens; generate_kwargs follow the VEZILKA model card.
        result = asr(
            {"array": samples, "sampling_rate": 16000},
            generate_kwargs={"max_new_tokens": 192, "num_beams": 4},
        )
        text = str(result.get("text", "")).strip() if isinstance(result, dict) else str(result).strip()
        return AsrResult(text=text, language="mk", engine=f"moonshine-local:{self._settings.moonshine_model}")


class LocalVezilkaWhisperAsrProvider:
    """VEZILKA Whisper Large V3 Turbo LoRA adapter (most accurate VEZILKA ASR model, CC BY-NC)."""

    def __init__(self, settings: Settings) -> None:
        self._settings = settings
        self._pipeline = None

    def _get_pipeline(self):
        if self._pipeline is None:
            self._pipeline = _load_vezilka_whisper_pipeline(self._settings)
        return self._pipeline

    async def transcribe(self, content: bytes, filename: str, content_type: str) -> AsrResult:
        asr = self._get_pipeline()
        samples = _decode_audio_16k_mono(content)
        result = asr(
            {"array": samples, "sampling_rate": 16000},
            generate_kwargs={"language": "macedonian", "task": "transcribe", "num_beams": 4},
        )
        text = str(result.get("text", "")).strip() if isinstance(result, dict) else str(result).strip()
        return AsrResult(text=text, language="mk", engine=f"vezilka-whisper-local:{self._settings.vezilka_whisper_adapter}")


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
        if settings.asr_engine == "vezilka-whisper":
            asr_provider: AsrProvider = LocalVezilkaWhisperAsrProvider(settings)
        elif settings.asr_engine == "whisper":
            asr_provider = LocalWhisperAsrProvider(settings)
        else:
            asr_provider = LocalMoonshineAsrProvider(settings)
        return LocalPaddleOcrProvider(settings), asr_provider, MockTtsProvider()
    return MockOcrProvider(), MockAsrProvider(), MockTtsProvider()
