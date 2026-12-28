
from fastapi import APIRouter, File, Form, HTTPException, UploadFile, Depends
from postgrest.exceptions import APIError

from app.core.security import create_access_token
from app.core.student_auth import get_current_student
from app.services.face_service import find_best_student_match
from app.db.supabase import get_supabase
from app.services.face_service import (
    extract_face_embedding,
    FaceRecognitionError,
)
from app.services.voice_service import (
    extract_voice_embedding,
    VoiceRecognitionError,
)

router = APIRouter()

MAX_IMAGE_SIZE = 5 * 1024 * 1024  # 5 MB
MAX_AUDIO_SIZE = 10 * 1024 * 1024  # 10 MB


@router.post("/register")
async def register_student(
    name: str = Form(...),
    consent: bool = Form(...),
    image: UploadFile = File(...),
):
    # Validate name.
    name = name.strip()

    if not name:
        raise HTTPException(
            status_code=400,
            detail="Student name cannot be empty.",
        )

    # Require explicit biometric consent.
    if not consent:
        raise HTTPException(
            status_code=400,
            detail="Consent is required for face registration.",
        )

    # Validate image type.
    if image.content_type not in [
        "image/jpeg",
        "image/png",
        "image/webp",
    ]:
        raise HTTPException(
            status_code=400,
            detail="Only JPEG, PNG and WebP images are supported.",
        )

    # Read a maximum of 5 MB + 1 byte.
    image_bytes = await image.read(MAX_IMAGE_SIZE + 1)

    if len(image_bytes) > MAX_IMAGE_SIZE:
        raise HTTPException(
            status_code=413,
            detail="Image size must not exceed 5 MB.",
        )

    # Extract face embedding.
    try:
        embedding = extract_face_embedding(image_bytes)
    except FaceRecognitionError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error),
        )

    # Save student in Supabase.
    try:
        result = (
            get_supabase()
            .table("students")
            .insert({
                "name": name,
                "face_embedding": embedding,
            })
            .execute()
        )

        if not result.data:
            raise HTTPException(
                status_code=500,
                detail="Student registration failed.",
            )

        student = result.data[0]

        return {
            "message": "Student registered successfully.",
            "student_id": student["student_id"],
            "name": student["name"],
        }

    except APIError as error:
        raise HTTPException(
            status_code=500,
            detail="Database registration failed.",
        ) from error

    finally:
        await image.close()


@router.post("/login")
async def login_student(
    image: UploadFile = File(...),
):
    # Validate image type.
    if image.content_type not in [
        "image/jpeg",
        "image/png",
        "image/webp",
    ]:
        raise HTTPException(
            status_code=400,
            detail="Only JPEG, PNG and WebP images are supported.",
        )

    try:
        # Read image with a 5 MB limit.
        image_bytes = await image.read(MAX_IMAGE_SIZE + 1)

        if len(image_bytes) > MAX_IMAGE_SIZE:
            raise HTTPException(
                status_code=413,
                detail="Image size must not exceed 5 MB.",
            )

        # Extract the login face embedding.
        try:
            login_embedding = extract_face_embedding(image_bytes)
        except FaceRecognitionError as error:
            raise HTTPException(
                status_code=400,
                detail=str(error),
            )

        # Fetch registered students.
        try:
            result = (
                get_supabase()
                .table("students")
                .select("student_id,name,face_embedding")
                .execute()
            )
        except APIError as error:
            raise HTTPException(
                status_code=503,
                detail="Could not retrieve student records.",
            ) from error

        students = result.data or []

        if not students:
            raise HTTPException(
                status_code=404,
                detail="No registered students found.",
            )

        # Find the best matching student.
        match = find_best_student_match(
            login_embedding,
            students,
        )

        # Temporary threshold for local testing only.
        # We will calibrate this using test images.
        FACE_MATCH_THRESHOLD = 0.50

        if (
            match is None
            or match["similarity"] < FACE_MATCH_THRESHOLD
        ):
            raise HTTPException(
                status_code=401,
                detail="Face not recognized. Please try again.",
            )

        # Create student JWT.
        access_token = create_access_token(
            subject_id=match["student_id"],
            role="student",
        )

        return {
            "message": "Student login successful.",
            "access_token": access_token,
            "token_type": "bearer",
            "student": {
                "student_id": match["student_id"],
                "name": match["name"],
            },
            "similarity": round(match["similarity"], 4),
        }

    finally:
        await image.close()


@router.post("/voice/enroll")
async def enroll_student_voice(
    audio: UploadFile = File(...),
    current_student: dict = Depends(get_current_student),
):
    # Validate audio format.
    if audio.content_type not in [
        "audio/wav",
        "audio/x-wav",
        "audio/flac",
    ]:
        raise HTTPException(
            status_code=400,
            detail="Only WAV and FLAC audio files are supported.",
        )

    try:
        # Read audio with a 10 MB limit.
        audio_bytes = await audio.read(MAX_AUDIO_SIZE + 1)

        if len(audio_bytes) > MAX_AUDIO_SIZE:
            raise HTTPException(
                status_code=413,
                detail="Audio file must not exceed 10 MB.",
            )

        if not audio_bytes:
            raise HTTPException(
                status_code=400,
                detail="Audio file cannot be empty.",
            )

        # Extract voice embedding.
        try:
            voice_embedding = extract_voice_embedding(audio_bytes)
        except VoiceRecognitionError as error:
            raise HTTPException(
                status_code=400,
                detail=str(error),
            )

        # Save voice embedding to the student's profile.
        try:
            result = (
                get_supabase()
                .table("students")
                .update({
                    "voice_embedding": voice_embedding,
                })
                .eq(
                    "student_id",
                    current_student["student_id"],
                )
                .execute()
            )

            if not result.data:
                raise HTTPException(
                    status_code=404,
                    detail="Student profile not found.",
                )

        except APIError as error:
            raise HTTPException(
                status_code=500,
                detail="Could not save voice profile.",
            ) from error

        return {
            "message": "Voice profile enrolled successfully.",
            "student_id": current_student["student_id"],
        }

    finally:
        await audio.close()


@router.get("/me")
def get_student_profile(
    current_student: dict = Depends(get_current_student),
):
    return current_student

