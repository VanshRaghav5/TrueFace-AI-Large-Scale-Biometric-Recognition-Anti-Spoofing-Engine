"""Settings endpoint — read and persist decision-policy thresholds.

Thresholds are stored in a JSON file (settings_override.json) at the
project root. On startup the authentication service reads from
config.py defaults; this endpoint lets the UI override them at runtime
and persist the changes across restarts.
"""

from __future__ import annotations

import json
from pathlib import Path

from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel, Field

from ....core.config import settings as app_settings

router = APIRouter()

# Where overrides are persisted
SETTINGS_FILE = Path(__file__).resolve().parents[5] / "settings_override.json"

# Defaults mirror config.py so the UI always has something to show
DEFAULTS = {
    "face_match_threshold": app_settings.FACE_MATCH_THRESHOLD,
    "voice_match_threshold": app_settings.VOICE_MATCH_THRESHOLD,  # 0.50
    "face_liveness_min_confidence": app_settings.FACE_LIVENESS_MIN_CONFIDENCE,
    "face_deepfake_min_authenticity": app_settings.FACE_DEEPFAKE_MIN_AUTHENTICITY,
    "voice_liveness_min_confidence": app_settings.VOICE_LIVENESS_MIN_CONFIDENCE,
    "fusion_weight_face": app_settings.FUSION_WEIGHT_FACE,
    "fusion_weight_voice": app_settings.FUSION_WEIGHT_VOICE,
}


class ThresholdSettings(BaseModel):
    face_match_threshold: float = Field(..., ge=0.0, le=1.0)
    voice_match_threshold: float = Field(..., ge=0.0, le=1.0)
    face_liveness_min_confidence: float = Field(..., ge=0.0, le=1.0)
    face_deepfake_min_authenticity: float = Field(..., ge=0.0, le=1.0)
    voice_liveness_min_confidence: float = Field(..., ge=0.0, le=1.0)
    fusion_weight_face: float = Field(..., ge=0.0, le=1.0)
    fusion_weight_voice: float = Field(..., ge=0.0, le=1.0)


def _load() -> dict:
    """Load persisted overrides, falling back to defaults for missing keys."""
    if SETTINGS_FILE.is_file():
        try:
            data = json.loads(SETTINGS_FILE.read_text(encoding="utf-8"))
            # Merge so new keys added in future always have a value
            return {**DEFAULTS, **data}
        except Exception:
            pass
    return dict(DEFAULTS)


def _save(data: dict) -> None:
    SETTINGS_FILE.parent.mkdir(parents=True, exist_ok=True)
    SETTINGS_FILE.write_text(json.dumps(data, indent=2), encoding="utf-8")


def _apply_to_runtime(data: dict) -> None:
    """Push new thresholds into the live authentication service instance."""
    try:
        from ....services.authentication_service_optimized import auth_service
        from ....fusion.fusion_engine import FusionEngine
        from ....fusion.risk_engine import RiskEngine
        from ....fusion.decision_policy import DecisionPolicy

        auth_service.fusion_engine = FusionEngine(
            weight_face=data["fusion_weight_face"],
            weight_voice=data["fusion_weight_voice"],
        )
        auth_service.risk_engine = RiskEngine(
            min_face_liveness=data["face_liveness_min_confidence"],
            min_deepfake_genuineness=data["face_deepfake_min_authenticity"],
            min_voice_antispoof=data["voice_liveness_min_confidence"],
        )
        auth_service.decision_policy = DecisionPolicy(
            min_identity_threshold=data["face_match_threshold"],
            min_authenticity_threshold=min(
                data["face_liveness_min_confidence"],
                data["face_deepfake_min_authenticity"],
            ),
        )
    except Exception as exc:
        # Non-fatal — values are persisted even if live reload fails
        print(f"[SETTINGS] Live reload failed: {exc}")


@router.get("/thresholds", response_model=ThresholdSettings)
async def get_thresholds():
    """Return current threshold configuration."""
    return _load()


@router.post("/thresholds", response_model=ThresholdSettings)
async def save_thresholds(payload: ThresholdSettings):
    """Persist new thresholds and apply them to the running service immediately."""
    data = payload.dict()
    try:
        _save(data)
        _apply_to_runtime(data)
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to save settings: {exc}",
        )
    return data
