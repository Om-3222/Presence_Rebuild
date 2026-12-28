from fastapi import APIRouter, Depends, HTTPException
from postgrest.exceptions import APIError

from app.core.student_auth import get_current_student
from app.db.supabase import get_supabase


router = APIRouter()


@router.get("/history")
async def get_student_attendance_history(
    current_student: dict = Depends(get_current_student),
):
    supabase = get_supabase()

    student_id = current_student["student_id"]

    try:
        response = (
            supabase.table("attendance_logs")
            .select(
                """
                id,
                session_id,
                student_id,
                is_present,
                timestamp,
                attendance_sessions!inner (
                    session_id,
                    subject_id,
                    start_time,
                    end_time,
                    created_at,
                    status
                )
                """
            )
            .eq("student_id", student_id)
            .eq("attendance_sessions.status", "confirmed")
            .order("timestamp", desc=True)
            .execute()
        )

        return {
            "attendance_history": response.data
        }

    except APIError:
        raise HTTPException(
            status_code=500,
            detail="Unable to retrieve attendance history.",
        )