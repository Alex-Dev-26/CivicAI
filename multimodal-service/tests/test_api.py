from fastapi.testclient import TestClient

from app.config import Settings
from app.main import create_app


def _client(mode: str = "mock") -> TestClient:
    settings = Settings(multimodal_mode=mode)  # type: ignore[arg-type]
    return TestClient(create_app(settings))


def test_health_ok() -> None:
    client = _client("mock")
    resp = client.get("/health")
    assert resp.status_code == 200
    body = resp.json()
    assert body["status"] == "ok"
    assert body["mode"] == "mock"
    assert set(body["capabilities"]) == {"ocr", "asr", "tts"}


def test_ocr_success_and_validation() -> None:
    client = _client("mock")

    ok_resp = client.post(
        "/ocr",
        files={"file": ("doc.png", b"\x89PNG\r\n\x1a\nfake", "image/png")},
    )
    assert ok_resp.status_code == 200
    assert len(ok_resp.json()["text"]) > 0
    assert ok_resp.json()["engine"] == "paddleocr-mock"

    bad_ext = client.post(
        "/ocr",
        files={"file": ("script.exe", b"mz", "application/octet-stream")},
    )
    assert bad_ext.status_code == 400

    empty_resp = client.post(
        "/ocr",
        files={"file": ("empty.png", b"", "image/png")},
    )
    assert empty_resp.status_code == 400


def test_asr_success_and_validation() -> None:
    client = _client("mock")

    ok_resp = client.post(
        "/asr",
        files={"file": ("voice.webm", b"webm-audio-bytes", "audio/webm")},
    )
    assert ok_resp.status_code == 200
    assert ok_resp.json()["language"] == "mk"
    assert len(ok_resp.json()["text"]) > 0

    bad_ext = client.post(
        "/asr",
        files={"file": ("notes.txt", b"hello", "text/plain")},
    )
    assert bad_ext.status_code == 400


def test_tts_success_and_validation() -> None:
    client = _client("mock")

    ok_resp = client.post("/tts", json={"text": "Здраво, ова е тест."})
    assert ok_resp.status_code == 200
    assert ok_resp.headers["content-type"].startswith("audio/wav")
    assert ok_resp.content[:4] == b"RIFF"

    empty_resp = client.post("/tts", json={"text": "   "})
    assert empty_resp.status_code == 422
