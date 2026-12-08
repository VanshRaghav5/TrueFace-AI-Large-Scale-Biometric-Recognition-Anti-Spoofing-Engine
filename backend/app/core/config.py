from pathlib import Path
from typing import List, Optional

from pydantic_settings import BaseSettings, SettingsConfigDict

PROJECT_ROOT = Path(__file__).resolve().parents[3]


class Settings(BaseSettings):
    ENVIRONMENT: str = "development"
    DEBUG: bool = True
    PROJECT_NAME: str = "TrueFace AI-X"
    API_V1_STR: str = "/api/v1"
    SECRET_KEY: str = "temporary-secret-key-for-development-change-in-prod"
    ALLOWED_ORIGINS: List[str] = [
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ]

    POSTGRES_SERVER: str = "localhost"
    POSTGRES_PORT: int = 5432
    POSTGRES_USER: str = "postgres"
    POSTGRES_PASSWORD: str = ""
    POSTGRES_DB: str = "trueface_db"
    DATABASE_URL: Optional[str] = None

    VECTOR_STORE_TYPE: str = "faiss"
    FAISS_INDEX_PATH: str = "backend/app/search/indices/face_gallery.index"
    IDENTITY_MAPPING_PATH: str = "backend/app/search/indices/identity_mapping.json"
    VECTOR_DIMENSION: int = 512
    FACE_MODEL_PACK: str = "buffalo_l"
    FACE_DET_SIZE: int = 640
    FACE_LIVENESS_MODEL_PATH: str = "models/liveness/anti-spoof-mn3.onnx"
    FACE_LIVENESS_V2_PATH: str = "models/liveness/2.7_80x80_MiniFASNetV2.onnx"
    FACE_LIVENESS_V1SE_PATH: str = "models/liveness/4_0_0_80x80_MiniFASNetV1SE.onnx"
    FACE_DEEPFAKE_MODEL_PATH: str = "models/deepfake/deepfake_detector.onnx"
    FACE_DEEPFAKE_MIN_AUTHENTICITY: float = 0.75
    REQUIRE_SECURITY_PIN: bool = True

    FACE_MATCH_THRESHOLD: float = 0.75
    VOICE_MATCH_THRESHOLD: float = 0.50  # Lowered from 0.70 — ECAPA-TDNN on browser mic typically scores 0.50-0.75
    FACE_LIVENESS_MIN_CONFIDENCE: float = 0.80
    VOICE_LIVENESS_MIN_CONFIDENCE: float = 0.80
    FUSION_WEIGHT_FACE: float = 0.60
    FUSION_WEIGHT_VOICE: float = 0.40

    # Voice / speaker verification (SpeechBrain ECAPA-TDNN, VoxCeleb)
    # The speaker encoder is downloaded once from HuggingFace into
    # VOICE_SPEAKER_MODEL_PATH (gitignored) and reused for all inference.
    VOICE_SPEAKER_ENABLED: bool = True
    VOICE_SPEAKER_HF_SOURCE: str = "speechbrain/spkrec-ecapa-voxceleb"
    VOICE_SPEAKER_MODEL_PATH: str = "models/voice/speaker_verification"
    VOICE_SPEAKER_DEVICE: str = "cpu"
    VOICE_EMBEDDING_DIMENSION: int = 192
    VOICE_INFERENCE_TIMEOUT: float = 10.0

    # Voice anti-spoofing (AASIST, pretrained on ASVspoof 2019 LA)
    # Pretrained weights are bundled at models/voice/anti_spoofing/AASIST.pth.
    # When unavailable the system falls back to an acoustic-spectral heuristic
    # (explicitly labeled in the result — never silent).
    VOICE_ANTISPOOF_ENABLED: bool = True
    VOICE_ANTISPOOF_MODEL_PATH: str = "models/voice/anti_spoofing/AASIST.pth"
    VOICE_ANTISPOOF_DEVICE: str = "cpu"
    VOICE_ANTISPOOF_THRESHOLD: float = 0.5  # bonafide softmax probability >= threshold

    LOG_LEVEL: str = "INFO"
    ENABLE_AUDIT_LOGGING: bool = True
    MASK_EMBEDDINGS_IN_LOGS: bool = True

    model_config = SettingsConfigDict(
        env_file=PROJECT_ROOT / ".env",
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore",
    )

    def database_url(self) -> str:
        if self.DATABASE_URL:
            return self.DATABASE_URL
        if not self.POSTGRES_PASSWORD:
            raise RuntimeError(
                "Database is not configured. Set DATABASE_URL or POSTGRES_PASSWORD."
            )
        return (
            "postgresql+asyncpg://"
            f"{self.POSTGRES_USER}:{self.POSTGRES_PASSWORD}@"
            f"{self.POSTGRES_SERVER}:{self.POSTGRES_PORT}/{self.POSTGRES_DB}"
        )


settings = Settings()
