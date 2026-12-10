from functools import lru_cache
from typing import Literal

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Configuration for the CivicAI multimodal sidecar."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    multimodal_mode: Literal["mock", "local", "remote"] = "mock"
    cors_origins: str = "http://localhost:8080,http://127.0.0.1:8080"

    vezilka_ocr_url: str = ""
    vezilka_asr_url: str = ""
    vezilka_tts_url: str = ""
    vezilka_api_key: str = ""

    ocr_lang: str = "mk"
    # Local ASR engine: VEZILKA fine-tuned Moonshine (default), VEZILKA Whisper LoRA, or generic faster-whisper.
    asr_engine: Literal["moonshine", "vezilka-whisper", "whisper"] = "moonshine"
    moonshine_model: str = "vezilka-ai/vezilka-moonshine-base-mk"
    vezilka_whisper_adapter: str = "vezilka-ai/vezilka-whisper-large-v3-turbo-mk-lora"
    whisper_base_model: str = "openai/whisper-large-v3-turbo"
    whisper_model: str = "small"
    max_upload_mb: int = 15
    request_timeout_seconds: float = 30.0

    @property
    def cors_origins_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]

    @property
    def max_upload_bytes(self) -> int:
        return self.max_upload_mb * 1024 * 1024


@lru_cache
def get_settings() -> Settings:
    return Settings()
