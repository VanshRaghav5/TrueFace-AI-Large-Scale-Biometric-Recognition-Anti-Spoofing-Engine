from fastapi import APIRouter, UploadFile, File, Form, HTTPException, status, Depends
from typing import Optional
from sqlalchemy.ext.asyncio import AsyncSession
from ....schemas.authentication import AuthenticationResponse
from ....services.authentication_service_optimized import AuthenticationServiceOptimized
from ....services.audit_service import AuditService
from ....db.database import get_db, get_session_factory
from ....core.reason_codes import get_all_reason_explanations, get_primary_failure_reason
import asyncio

router = APIRouter()
auth_service = AuthenticationServiceOptimized()
audit_service = AuditService()

@router.post("/verify", response_model=AuthenticationResponse)
async def verify_biometrics(
    claimed_subject_id: Optional[str] = Form(None),
    face_image: Optional[UploadFile] = File(None),
    voice_sample: Optional[UploadFile] = File(None),
    security_pin: Optional[str] = Form(None),
    session: AsyncSession = Depends(get_db),
):
    try:
        # Read uploaded files in parallel for faster I/O
        read_tasks = []
        if face_image:
            read_tasks.append(face_image.read())
        if voice_sample:
            read_tasks.append(voice_sample.read())
        
        if len(read_tasks) == 2:
            face_bytes, voice_bytes = await asyncio.gather(*read_tasks)
        elif len(read_tasks) == 1:
            if face_image:
                face_bytes = await read_tasks[0]
                voice_bytes = None
            else:
                voice_bytes = await read_tasks[0]
                face_bytes = None
        else:
            face_bytes, voice_bytes = None, None

        # Optimized verification with parallel processing
        result = await auth_service.verify(
            claimed_subject_id=claimed_subject_id,
            face_bytes=face_bytes,
            voice_bytes=voice_bytes,
            security_pin=security_pin,
            session=session,
        )

        # Add detailed reason explanations to response
        result_dict = result.dict()
        result_dict["reason_explanations"] = get_all_reason_explanations(result.reason_codes)
        result_dict["primary_failure_reason"] = None
        if result.overall_decision in ["block", "step_up"]:
            result_dict["primary_failure_reason"] = get_primary_failure_reason(result.reason_codes)

        # Record audit event using a fresh dedicated session so it
        # is never affected by the request session's lifecycle.
        async def _record_audit():
            async with get_session_factory()() as audit_session:
                try:
                    await audit_service.record_verification(result, audit_session)
                    await audit_session.commit()
                except Exception as exc:
                    await audit_session.rollback()
                    print(f"[AUDIT] Failed to record event: {exc}")

        asyncio.create_task(_record_audit())

        return result_dict
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Biometric processing failed: {str(e)}"
        )
