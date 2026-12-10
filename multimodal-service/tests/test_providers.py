import asyncio
import importlib.util
import io
import wave
import pytest
from fastapi import HTTPException

import app.providers as providers
from app.config import Settings
from app.providers import (
    LocalMoonshineAsrProvider,
    LocalPaddleOcrProvider,
    RemoteAsrProvider,
    RemoteOcrProvider,
    RemoteTtsProvider,
    build_providers,
)


def _wav_bytes() -> bytes:
    buf = io.BytesIO()
    with wave.open(buf, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(16000)
        wf.writeframes(b"\x00\x00" * 1600)
    return buf.getvalue()


def test_build_providers_local_defaults_to_moonshine() -> None:
    _, asr, _ = build_providers(Settings(multimodal_mode="local"))
    assert isinstance(asr, LocalMoonshineAsrProvider)


def test_moonshine_provider_decodes_audio_and_trims_text() -> None:
    pytest.importorskip("av")
    provider = LocalMoonshineAsrProvider(Settings(multimodal_mode="local"))

    def fake_pipeline(audio, generate_kwargs=None):
        assert audio["sampling_rate"] == 16000
        assert generate_kwargs == {"max_new_tokens": 192, "num_beams": 4}
        assert len(audio["array"]) > 0
        return {"text": "  Како да пријавам новороденче?  "}

    provider._pipeline = fake_pipeline
    result = asyncio.run(provider.transcribe(_wav_bytes(), "voice.wav", "audio/wav"))
    assert result.text == "Како да пријавам новороденче?"
    assert result.language == "mk"
    assert result.engine.startswith("moonshine-local:vezilka-ai/vezilka-moonshine-base-mk")


def test_local_ocr_corrupt_image_is_400_not_500() -> None:
    pytest.importorskip("PIL")
    pytest.importorskip("numpy")
    provider = LocalPaddleOcrProvider(Settings(multimodal_mode="local"))
    provider._ocr = object()  # never reached: image loading fails first
    with pytest.raises(HTTPException) as exc:
        asyncio.run(provider.extract_text(b"not an image", "doc.png", "image/png"))
    assert exc.value.status_code == 400


def test_local_ocr_pdf_without_pypdfium2_is_503() -> None:
    if importlib.util.find_spec("pypdfium2") is not None:
        pytest.skip("pypdfium2 installed; missing-dependency path not applicable")
    pytest.importorskip("PIL")
    pytest.importorskip("numpy")
    provider = LocalPaddleOcrProvider(Settings(multimodal_mode="local"))
    provider._ocr = object()
    with pytest.raises(HTTPException) as exc:
        asyncio.run(provider.extract_text(b"%PDF-1.4 fake", "doc.pdf", "application/pdf"))
    assert exc.value.status_code == 503


class _FakeResponse:
    def __init__(self, status_code=200, payload=None, content=b"", headers=None):
        self.status_code = status_code
        self._payload = payload or {}
        self.content = content
        self.headers = headers or {}

    def json(self):
        return self._payload


def _install_fake_httpx(monkeypatch, response: _FakeResponse, captured: dict) -> None:
    class FakeClient:
        def __init__(self, timeout=None):
            captured["timeout"] = timeout

        async def __aenter__(self):
            return self

        async def __aexit__(self, *args):
            return False

        async def post(self, url, **kwargs):
            captured["url"] = url
            captured.update(kwargs)
            return response

    monkeypatch.setattr(providers.httpx, "AsyncClient", FakeClient)


def test_remote_ocr_provider_parses_response(monkeypatch) -> None:
    captured: dict = {}
    _install_fake_httpx(
        monkeypatch,
        _FakeResponse(payload={"text": " Барање ", "confidence": 0.9, "engine": "paddleocr-vezilka"}),
        captured,
    )
    provider = RemoteOcrProvider(Settings(multimodal_mode="remote", vezilka_ocr_url="https://example.test/ocr"))
    result = asyncio.run(provider.extract_text(b"img", "doc.png", "image/png"))
    assert result.text == "Барање"
    assert result.confidence == 0.9
    assert captured["url"] == "https://example.test/ocr"
    assert "file" in captured["files"]


def test_remote_asr_provider_unconfigured_is_503() -> None:
    provider = RemoteAsrProvider(Settings(multimodal_mode="remote"))
    with pytest.raises(HTTPException) as exc:
        asyncio.run(provider.transcribe(b"audio", "voice.webm", "audio/webm"))
    assert exc.value.status_code == 503


def test_remote_tts_provider_returns_audio_bytes(monkeypatch) -> None:
    captured: dict = {}
    _install_fake_httpx(
        monkeypatch,
        _FakeResponse(content=b"RIFFfake", headers={"content-type": "audio/wav"}),
        captured,
    )
    provider = RemoteTtsProvider(Settings(multimodal_mode="remote", vezilka_tts_url="https://example.test/tts"))
    result = asyncio.run(provider.synthesize("Здраво"))
    assert result.audio_bytes == b"RIFFfake"
    assert result.content_type == "audio/wav"
    assert captured["json"] == {"text": "Здраво", "language": "mk"}


def test_remote_provider_upstream_error_is_502(monkeypatch) -> None:
    captured: dict = {}
    _install_fake_httpx(monkeypatch, _FakeResponse(status_code=500), captured)
    provider = RemoteOcrProvider(Settings(multimodal_mode="remote", vezilka_ocr_url="https://example.test/ocr"))
    with pytest.raises(HTTPException) as exc:
        asyncio.run(provider.extract_text(b"img", "doc.png", "image/png"))
    assert exc.value.status_code == 502


def test_settings_defaults_to_vezilka_moonshine_base() -> None:
    settings = Settings()
    assert settings.asr_engine == "moonshine"
    assert settings.moonshine_model == "vezilka-ai/vezilka-moonshine-base-mk"
