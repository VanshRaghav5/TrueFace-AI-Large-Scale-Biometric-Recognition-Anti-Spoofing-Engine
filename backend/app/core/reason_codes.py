"""
Reason Codes for Authentication Decisions
Provides human-readable explanations for verification outcomes.
"""

from typing import Dict, List
from enum import Enum

class ReasonCodeCategory(str, Enum):
    """Categories for grouping reason codes."""
    IDENTITY = "identity"
    LIVENESS = "liveness"
    DEEPFAKE = "deepfake"
    VOICE = "voice"
    PIN = "pin"
    SYSTEM = "system"

class ReasonCode:
    """Structure for a reason code with explanation."""
    def __init__(
        self,
        code: str,
        category: ReasonCodeCategory,
        severity: str,  # "info", "warning", "error", "success"
        short_message: str,
        detailed_explanation: str,
        user_action: str = None,
    ):
        self.code = code
        self.category = category
        self.severity = severity
        self.short_message = short_message
        self.detailed_explanation = detailed_explanation
        self.user_action = user_action

# Define all reason codes
REASON_CODES: Dict[str, ReasonCode] = {
    # Identity Match Codes
    "FACE_IDENTITY_MATCH": ReasonCode(
        code="FACE_IDENTITY_MATCH",
        category=ReasonCodeCategory.IDENTITY,
        severity="success",
        short_message="Face identity verified",
        detailed_explanation="Your facial features match the enrolled template with high confidence.",
        user_action=None,
    ),
    "FACE_IDENTITY_UNKNOWN": ReasonCode(
        code="FACE_IDENTITY_UNKNOWN",
        category=ReasonCodeCategory.IDENTITY,
        severity="error",
        short_message="Face not recognized",
        detailed_explanation="Your facial features do not match any enrolled identity in the system. The similarity score is below the required threshold.",
        user_action="Ensure you are enrolled in the system. If enrolled, try capturing your face in better lighting conditions or at a different angle.",
    ),
    "FACE_IDENTITY_LOW_SIMILARITY": ReasonCode(
        code="FACE_IDENTITY_LOW_SIMILARITY",
        category=ReasonCodeCategory.IDENTITY,
        severity="warning",
        short_message="Face similarity below threshold",
        detailed_explanation="Your face partially matches an enrolled identity but the confidence score is too low for verification.",
        user_action="Try again with better lighting, remove glasses or accessories, and face the camera directly.",
    ),
    "FACE_NOT_DETECTED": ReasonCode(
        code="FACE_NOT_DETECTED",
        category=ReasonCodeCategory.IDENTITY,
        severity="error",
        short_message="No face detected in image",
        detailed_explanation="The system could not detect a face in the provided image. This may be due to poor lighting, image quality, or angle.",
        user_action="Ensure your face is clearly visible, well-lit, and directly facing the camera. Avoid extreme angles or obstructions.",
    ),
    "FACE_MULTIPLE_DETECTED": ReasonCode(
        code="FACE_MULTIPLE_DETECTED",
        category=ReasonCodeCategory.IDENTITY,
        severity="error",
        short_message="Multiple faces detected",
        detailed_explanation="More than one face was detected in the image. Only one person should be present for authentication.",
        user_action="Ensure only your face is visible in the frame. Remove other people or face images from the background.",
    ),
    
    # Liveness / PAD Codes
    "PAD_REAL_FACE": ReasonCode(
        code="PAD_REAL_FACE",
        category=ReasonCodeCategory.LIVENESS,
        severity="success",
        short_message="Live face detected",
        detailed_explanation="Liveness detection confirmed you are a real person, not a photo, video, or mask.",
        user_action=None,
    ),
    "PAD_SPOOF_DETECTED": ReasonCode(
        code="PAD_SPOOF_DETECTED",
        category=ReasonCodeCategory.LIVENESS,
        severity="error",
        short_message="Spoof attack detected",
        detailed_explanation="The system detected a presentation attack. This indicates you may be using a photo, video replay, or 3D mask instead of your live face.",
        user_action="Use your actual live face for authentication. Photos, videos, and masks are not permitted.",
    ),
    "PAD_LOW_CONFIDENCE": ReasonCode(
        code="PAD_LOW_CONFIDENCE",
        category=ReasonCodeCategory.LIVENESS,
        severity="warning",
        short_message="Liveness check uncertain",
        detailed_explanation="The liveness detection system could not confidently determine if you are live or spoofed.",
        user_action="Try again with better lighting and ensure your face is moving naturally (blink, slight head movement).",
    ),
    "PAD_UNAVAILABLE": ReasonCode(
        code="PAD_UNAVAILABLE",
        category=ReasonCodeCategory.LIVENESS,
        severity="info",
        short_message="Liveness check skipped",
        detailed_explanation="The presentation attack detection model is not available. Liveness was not verified.",
        user_action=None,
    ),
    
    # Deepfake Detection Codes
    "DEEPFAKE_AUTHENTIC": ReasonCode(
        code="DEEPFAKE_AUTHENTIC",
        category=ReasonCodeCategory.DEEPFAKE,
        severity="success",
        short_message="Authentic face verified",
        detailed_explanation="No digital manipulation or deepfake artifacts were detected in your face image.",
        user_action=None,
    ),
    "DEEPFAKE_MANIPULATED": ReasonCode(
        code="DEEPFAKE_MANIPULATED",
        category=ReasonCodeCategory.DEEPFAKE,
        severity="error",
        short_message="Manipulation detected",
        detailed_explanation="The system detected signs of digital manipulation, face swap, or deepfake technology in the image.",
        user_action="Use an unedited, authentic image captured directly from a camera. Do not use filtered or manipulated images.",
    ),
    "DEEPFAKE_LOW_CONFIDENCE": ReasonCode(
        code="DEEPFAKE_LOW_CONFIDENCE",
        category=ReasonCodeCategory.DEEPFAKE,
        severity="warning",
        short_message="Authenticity uncertain",
        detailed_explanation="The deepfake detector could not confidently verify the authenticity of your face image.",
        user_action="Ensure you're using a high-quality, unedited image. Avoid filters, face apps, or beauty modes.",
    ),
    "DEEPFAKE_UNAVAILABLE": ReasonCode(
        code="DEEPFAKE_UNAVAILABLE",
        category=ReasonCodeCategory.DEEPFAKE,
        severity="info",
        short_message="Deepfake check skipped",
        detailed_explanation="The deepfake detection model is not available. Manipulation detection was not performed.",
        user_action=None,
    ),
    
    # Voice Recognition Codes
    "VOICE_IDENTITY_MATCH": ReasonCode(
        code="VOICE_IDENTITY_MATCH",
        category=ReasonCodeCategory.VOICE,
        severity="success",
        short_message="Voice identity verified",
        detailed_explanation="Your voice characteristics match the enrolled voice template with high confidence.",
        user_action=None,
    ),
    "VOICE_ANTISPOOF_BONA_FIDE": ReasonCode(
        code="VOICE_ANTISPOOF_BONA_FIDE",
        category=ReasonCodeCategory.VOICE,
        severity="success",
        short_message="Live voice confirmed",
        detailed_explanation="Anti-spoofing analysis confirmed this is a genuine live voice recording, not a replay or synthetic speech.",
        user_action=None,
    ),
    "VOICE_SYNTHETIC_SPEECH_DETECTED": ReasonCode(
        code="VOICE_SYNTHETIC_SPEECH_DETECTED",
        category=ReasonCodeCategory.VOICE,
        severity="error",
        short_message="Synthetic voice detected",
        detailed_explanation="The audio sample was identified as synthetic, text-to-speech, or a replay attack.",
        user_action="Use your live voice recorded directly from a microphone. Pre-recorded or AI-generated audio is not permitted.",
    ),
    "VOICE_TEMPLATE_NOT_ENROLLED": ReasonCode(
        code="VOICE_TEMPLATE_NOT_ENROLLED",
        category=ReasonCodeCategory.VOICE,
        severity="warning",
        short_message="No voice template enrolled",
        detailed_explanation="No voice biometric template was found for this identity. Voice verification was skipped.",
        user_action="Enroll your voice biometrics to enable voice-based authentication.",
    ),
    "VOICE_IDENTITY_MISMATCH": ReasonCode(
        code="VOICE_IDENTITY_MISMATCH",
        category=ReasonCodeCategory.VOICE,
        severity="error",
        short_message="Voice does not match",
        detailed_explanation="Your voice did not match the enrolled voice template. The similarity score is below the required threshold.",
        user_action="Record in a quiet environment. Use the same passphrase you used during enrollment.",
    ),
    "VOICE_IDENTITY_UNKNOWN": ReasonCode(
        code="VOICE_IDENTITY_UNKNOWN",
        category=ReasonCodeCategory.VOICE,
        severity="error",
        short_message="Voice not recognized",
        detailed_explanation="Your voice does not match any enrolled voice template in the system.",
        user_action="Ensure you are enrolled with voice biometrics. If enrolled, record in a quiet environment.",
    ),
    "VOICE_NO_ENROLLED_TEMPLATES": ReasonCode(
        code="VOICE_NO_ENROLLED_TEMPLATES",
        category=ReasonCodeCategory.VOICE,
        severity="info",
        short_message="No voice templates enrolled",
        detailed_explanation="No voice biometric templates are enrolled in the system yet.",
        user_action="Enroll your voice biometrics first before attempting voice verification.",
    ),
    "VOICE_SPEECH_NOT_DETECTED": ReasonCode(
        code="VOICE_SPEECH_NOT_DETECTED",
        category=ReasonCodeCategory.VOICE,
        severity="error",
        short_message="No speech detected",
        detailed_explanation="The system could not detect clear speech in the audio sample. This may be due to background noise or low volume.",
        user_action="Record in a quiet environment. Speak clearly and ensure your microphone is working properly.",
    ),
    "VOICE_SYNTHETIC_DETECTED": ReasonCode(
        code="VOICE_SYNTHETIC_DETECTED",
        category=ReasonCodeCategory.VOICE,
        severity="error",
        short_message="Synthetic voice detected",
        detailed_explanation="The system detected that the voice may be synthetic, text-to-speech, or a recording replay.",
        user_action="Use your actual live voice. Recorded or synthesized audio is not permitted.",
    ),
    "VOICE_UNAVAILABLE": ReasonCode(
        code="VOICE_UNAVAILABLE",
        category=ReasonCodeCategory.VOICE,
        severity="info",
        short_message="Voice verification skipped",
        detailed_explanation="Voice verification was not performed because no voice sample was provided or the voice model is unavailable.",
        user_action=None,
    ),
    "VOICE_OPTIONAL_NOMATCH": ReasonCode(
        code="VOICE_OPTIONAL_NOMATCH",
        category=ReasonCodeCategory.VOICE,
        severity="info",
        short_message="Voice did not match (optional)",
        detailed_explanation="Voice verification was attempted but no match was found. This is informational only - voice is optional and does not block authentication if other factors pass.",
        user_action="For enhanced security, enroll your voice biometrics in the system.",
    ),
    
    # PIN Codes
    "PIN_VERIFIED": ReasonCode(
        code="PIN_VERIFIED",
        category=ReasonCodeCategory.PIN,
        severity="success",
        short_message="PIN correct",
        detailed_explanation="The security PIN you entered matches the enrolled PIN for this identity.",
        user_action=None,
    ),
    "PIN_REQUIRED": ReasonCode(
        code="PIN_REQUIRED",
        category=ReasonCodeCategory.PIN,
        severity="warning",
        short_message="PIN required",
        detailed_explanation="A security PIN is required for this identity but was not provided.",
        user_action="Please enter your security PIN to complete verification.",
    ),
    "PIN_INCORRECT": ReasonCode(
        code="PIN_INCORRECT",
        category=ReasonCodeCategory.PIN,
        severity="error",
        short_message="Incorrect PIN",
        detailed_explanation="The security PIN you entered does not match the PIN enrolled for this identity.",
        user_action="Double-check your PIN and try again. After multiple failed attempts, your account may be locked.",
    ),
    "PIN_NOT_ENROLLED": ReasonCode(
        code="PIN_NOT_ENROLLED",
        category=ReasonCodeCategory.PIN,
        severity="warning",
        short_message="PIN not configured",
        detailed_explanation="No security PIN was enrolled for this identity. PIN verification was skipped.",
        user_action="Consider enrolling a security PIN for additional protection.",
    ),
    
    # System Codes
    "SYSTEM_ERROR": ReasonCode(
        code="SYSTEM_ERROR",
        category=ReasonCodeCategory.SYSTEM,
        severity="error",
        short_message="System error occurred",
        detailed_explanation="An unexpected error occurred during verification. This may be a temporary issue.",
        user_action="Please try again. If the problem persists, contact system administrator.",
    ),
    "MODEL_UNAVAILABLE": ReasonCode(
        code="MODEL_UNAVAILABLE",
        category=ReasonCodeCategory.SYSTEM,
        severity="error",
        short_message="Verification service unavailable",
        detailed_explanation="One or more required biometric models are not available. The system cannot perform verification.",
        user_action="Please contact the system administrator. The biometric services need to be configured.",
    ),
    "MODEL_TIMEOUT": ReasonCode(
        code="MODEL_TIMEOUT",
        category=ReasonCodeCategory.SYSTEM,
        severity="error",
        short_message="Verification timeout",
        detailed_explanation="The verification process took too long and timed out.",
        user_action="Please try again. If the problem persists, contact system administrator.",
    ),
    "MODALITY_MISSING": ReasonCode(
        code="MODALITY_MISSING",
        category=ReasonCodeCategory.SYSTEM,
        severity="error",
        short_message="No biometrics provided",
        detailed_explanation="At least one biometric modality (face or voice) must be provided for verification.",
        user_action="Please provide a face image and/or voice sample.",
    ),
    "SIGNAL_CONFLICT": ReasonCode(
        code="SIGNAL_CONFLICT",
        category=ReasonCodeCategory.SYSTEM,
        severity="warning",
        short_message="Conflicting biometric signals",
        detailed_explanation="Face and voice verification produced conflicting results with significant difference.",
        user_action="This may indicate an attempted attack. Please try again or contact administrator.",
    ),
    "FACE_IDENTITY_MISMATCH": ReasonCode(
        code="FACE_IDENTITY_MISMATCH",
        category=ReasonCodeCategory.IDENTITY,
        severity="error",
        short_message="Face identity mismatch",
        detailed_explanation="Your face does not match the claimed identity.",
        user_action="Verify you entered the correct identity. If correct, ensure good lighting and face the camera directly.",
    ),
    "FACE_PAD_RISK": ReasonCode(
        code="FACE_PAD_RISK",
        category=ReasonCodeCategory.LIVENESS,
        severity="error",
        short_message="Liveness check failed",
        detailed_explanation="Liveness verification score is below the required threshold, indicating potential spoofing.",
        user_action="Use your live face. Ensure adequate lighting and that you're not using a photo or video.",
    ),
    "FACE_MANIPULATION_RISK": ReasonCode(
        code="FACE_MANIPULATION_RISK",
        category=ReasonCodeCategory.DEEPFAKE,
        severity="error",
        short_message="Manipulation detected",
        detailed_explanation="The image shows signs of digital manipulation or deepfake synthesis.",
        user_action="Use an unedited, original photo. Filtered or manipulated images are not permitted.",
    ),
    "AUDIO_SPOOF_RISK": ReasonCode(
        code="AUDIO_SPOOF_RISK",
        category=ReasonCodeCategory.VOICE,
        severity="error",
        short_message="Voice spoofing detected",
        detailed_explanation="The audio sample shows characteristics of synthetic speech or replay attack.",
        user_action="Use your live voice. Recorded or synthesized audio is not permitted.",
    ),
    "INSUFFICIENT_QUALITY": ReasonCode(
        code="INSUFFICIENT_QUALITY",
        category=ReasonCodeCategory.SYSTEM,
        severity="warning",
        short_message="Quality too low",
        detailed_explanation="The quality of your biometric sample (image or audio) is too low for reliable verification.",
        user_action="Use better lighting, a higher quality camera, or reduce background noise for audio.",
    ),
}

def get_reason_explanation(code: str) -> Dict[str, str]:
    """Get detailed explanation for a reason code."""
    if code not in REASON_CODES:
        return {
            "code": code,
            "category": "unknown",
            "severity": "info",
            "short_message": code.replace("_", " ").title(),
            "detailed_explanation": "Unknown reason code.",
            "user_action": None,
        }
    
    reason = REASON_CODES[code]
    return {
        "code": reason.code,
        "category": reason.category.value,
        "severity": reason.severity,
        "short_message": reason.short_message,
        "detailed_explanation": reason.detailed_explanation,
        "user_action": reason.user_action,
    }

def get_all_reason_explanations(codes: List[str]) -> List[Dict[str, str]]:
    """Get explanations for multiple reason codes."""
    return [get_reason_explanation(code) for code in codes]

def get_primary_failure_reason(codes: List[str]) -> Dict[str, str]:
    """Get the most critical failure reason from a list of codes."""
    # Priority: error > warning > info > success
    for code in codes:
        reason = REASON_CODES.get(code)
        if reason and reason.severity == "error":
            return get_reason_explanation(code)
    
    for code in codes:
        reason = REASON_CODES.get(code)
        if reason and reason.severity == "warning":
            return get_reason_explanation(code)
    
    # If no failures, return first code
    return get_reason_explanation(codes[0]) if codes else get_reason_explanation("SYSTEM_ERROR")
