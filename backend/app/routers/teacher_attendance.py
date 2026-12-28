
from fastapi import (
    APIRouter,
    Depends,
    File,
    Form,
    HTTPException,
    UploadFile,
    status,
)
from postgrest.exceptions import APIError

from app.core.teacher_auth import get_current_teacher
from app.db.supabase import get_supabase
from app.services.attendance_service import generate_attendance_preview
from app.services.face_service import FaceRecognitionError
from datetime import datetime
from pydantic import BaseModel, Field, StrictBool, model_validator
from app.services.voice_attendance_service import (
    generate_voice_attendance_preview,
)
from app.services.voice_service import VoiceRecognitionError



class AttendanceEntry(BaseModel):
    student_id: int = Field(gt=0)
    is_present: StrictBool


class ConfirmAttendanceRequest(BaseModel):
    subject_id: int = Field(gt=0)
    start_time: datetime
    end_time: datetime
    attendance: list[AttendanceEntry] = Field(min_length=1)

    @model_validator(mode="after")
    def validate_attendance(self):
        student_ids = [
            entry.student_id for entry in self.attendance
        ]

        if len(student_ids) != len(set(student_ids)):
            raise ValueError(
                "A student cannot appear more than once."
            )

        if self.end_time <= self.start_time:
            raise ValueError(
                "End time must be later than start time."
            )

        return self

router = APIRouter()


MAX_PHOTOS = 10
MAX_IMAGE_SIZE = 5 * 1024 * 1024  # 5 MB per image
MAX_VOICE_AUDIO_SIZE = 10 * 1024 * 1024


ALLOWED_CONTENT_TYPES = {
    "image/jpeg",
    "image/png",
    "image/webp",
}



@router.post("/preview")
async def preview_attendance(
    subject_id: int = Form(...),
    photos: list[UploadFile] = File(...),
    current_teacher: dict = Depends(get_current_teacher),
):
    supabase = get_supabase()

    # 1. Validate uploaded photos

    if not photos:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Upload at least one classroom photo.",
        )

    if len(photos) > MAX_PHOTOS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"You can upload a maximum of {MAX_PHOTOS} photos.",
        )

    image_files = []

    for photo in photos:
        if photo.content_type not in ALLOWED_CONTENT_TYPES:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Unsupported image format: {photo.filename}",
            )

        image_bytes = await photo.read()

        if not image_bytes:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"The uploaded file {photo.filename} is empty.",
            )

        if len(image_bytes) > MAX_IMAGE_SIZE:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"{photo.filename} exceeds the 5 MB limit.",
            )

        image_files.append(image_bytes)

    try:
        # 2. Retrieve subject and verify teacher ownership

        subject_response = (
            supabase.table("subjects")
            .select("subject_id, name, subject_code, section")
            .eq("subject_id", subject_id)
            .eq("teacher_id", current_teacher["teacher_id"])
            .execute()
        )

        if not subject_response.data:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Subject not found.",
            )

        subject = subject_response.data[0]

        # 3. Fetch students enrolled in this subject

        enrollment_response = (
            supabase.table("subject_students")
            .select("student_id")
            .eq("subject_id", subject_id)
            .execute()
        )

        student_ids = [
            enrollment["student_id"]
            for enrollment in enrollment_response.data
        ]

        if not student_ids:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="No students are enrolled in this subject.",
            )

        # 4. Fetch enrolled students and face embeddings

        students_response = (
            supabase.table("students")
            .select("student_id, name, face_embedding")
            .in_("student_id", student_ids)
            .execute()
        )

        enrolled_students = students_response.data

        # 5. Generate attendance preview

        preview = generate_attendance_preview(
            image_files=image_files,
            enrolled_students=enrolled_students,
        )

        return {
            "subject": subject,
            "preview": preview,
        }

    except HTTPException:
        raise

    except APIError:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to retrieve attendance data.",
        )

    except FaceRecognitionError as error:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(error),
        )



@router.post("/voice/preview")
async def preview_voice_attendance(
    subject_id: int = Form(...),
    audio: UploadFile = File(...),
    current_teacher: dict = Depends(get_current_teacher),
):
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
        audio_bytes = await audio.read(MAX_VOICE_AUDIO_SIZE + 1)

        if len(audio_bytes) > MAX_VOICE_AUDIO_SIZE:
            raise HTTPException(
                status_code=413,
                detail="Audio file must not exceed 10 MB.",
            )

        if not audio_bytes:
            raise HTTPException(
                status_code=400,
                detail="Audio file cannot be empty.",
            )

        supabase = get_supabase()

        # Verify that this subject belongs to the logged-in teacher.
        subject_response = (
            supabase.table("subjects")
            .select("subject_id, name, subject_code, section")
            .eq("subject_id", subject_id)
            .eq("teacher_id", current_teacher["teacher_id"])
            .execute()
        )

        if not subject_response.data:
            raise HTTPException(
                status_code=404,
                detail="Subject not found.",
            )

        # Get enrolled student IDs.
        enrollment_response = (
            supabase.table("subject_students")
            .select("student_id")
            .eq("subject_id", subject_id)
            .execute()
        )

        student_ids = [
            item["student_id"]
            for item in enrollment_response.data
        ]

        if not student_ids:
            raise HTTPException(
                status_code=400,
                detail="No students are enrolled in this subject.",
            )

        # Fetch enrolled students and their voice profiles.
        students_response = (
            supabase.table("students")
            .select("student_id, name, voice_embedding")
            .in_("student_id", student_ids)
            .execute()
        )

        enrolled_students = students_response.data

        if not any(
            student.get("voice_embedding")
            for student in enrolled_students
        ):
            raise HTTPException(
                status_code=400,
                detail="No enrolled students have voice profiles.",
            )

        try:
            preview = generate_voice_attendance_preview(
                audio_bytes=audio_bytes,
                enrolled_students=enrolled_students,
            )
        except VoiceRecognitionError as error:
            raise HTTPException(
                status_code=400,
                detail=str(error),
            ) from error

        return {
            "subject": subject_response.data[0],
            "preview": preview,
        }

    except HTTPException:
        raise
    except APIError as error:
        raise HTTPException(
            status_code=500,
            detail="Unable to generate voice attendance preview.",
        ) from error
    finally:
        await audio.close()



@router.post("/confirm", status_code=status.HTTP_201_CREATED)
async def confirm_attendance(
    request: ConfirmAttendanceRequest,
    current_teacher: dict = Depends(get_current_teacher),
):
    supabase = get_supabase()

    # 1. Validate the class time
    if request.end_time <= request.start_time:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="End time must be later than start time.",
        )

    # 2. Prepare attendance data
    attendance_data = [
        entry.model_dump()
        for entry in request.attendance
    ]

    try:
        # 3. Call the PostgreSQL function
        response = supabase.rpc(
            "confirm_attendance_session",
            {
                "p_subject_id": request.subject_id,
                "p_teacher_id": current_teacher["teacher_id"],
                "p_start_time": request.start_time.isoformat(),
                "p_end_time": request.end_time.isoformat(),
                "p_attendance": attendance_data,
            },
        ).execute()

        return {
            "message": "Attendance confirmed and saved successfully.",
            "session_id": response.data,
            "students_recorded": len(attendance_data),
        }

    except APIError as error:
        error_code = getattr(error, "code", None)

        # Overlapping confirmed session
        if error_code == "23P01":
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="An attendance session already exists during this time for this subject.",
            )

        # Validation errors raised by our PostgreSQL function
        if error_code == "P0001":
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Unable to confirm attendance. Check the subject, enrolled students, and attendance data.",
            )

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to save attendance.",
        )


@router.get("/sessions")
async def get_teacher_attendance_sessions(
    subject_id: int | None = None,
    current_teacher: dict = Depends(get_current_teacher),
):
    supabase = get_supabase()

    query = (
        supabase.table("attendance_sessions")
        .select(
            """
            session_id,
            subject_id,
            start_time,
            end_time,
            created_at,
            status,
            attendance_logs (
                student_id,
                is_present,
                timestamp
            )
            """
        )
        .eq("teacher_id", current_teacher["teacher_id"])
        .eq("status", "confirmed")
    )

    if subject_id is not None:
        query = query.eq("subject_id", subject_id)

    try:
        response = query.order(
            "start_time",
            desc=True,
        ).execute()

        return {
            "sessions": response.data
        }

    except APIError:
        raise HTTPException(
            status_code=500,
            detail="Unable to retrieve attendance sessions.",
        )