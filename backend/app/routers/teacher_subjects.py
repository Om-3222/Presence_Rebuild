
from fastapi import APIRouter, Depends, HTTPException, status
from postgrest.exceptions import APIError

from app.core.teacher_auth import get_current_teacher
from app.db.supabase import get_supabase
from app.schemas.subject import SubjectCreate

router = APIRouter()


# 1. Create a subject
@router.post("/", status_code=status.HTTP_201_CREATED)
def create_subject(
    subject: SubjectCreate,
    current_teacher: dict = Depends(get_current_teacher),
):
    supabase = get_supabase()

    try:
        teacher_id = current_teacher["teacher_id"]

        # Check whether this teacher already created a subject with this code
        existing = (
            supabase.table("subjects")
            .select("subject_id")
            .eq("teacher_id", teacher_id)
            .eq("subject_code", subject.subject_code)
            .execute()
        )

        if existing.data:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="You already have a subject with this code."
            )

        # Insert the new subject
        response = (
            supabase.table("subjects")
            .insert({
                "name": subject.name,
                "subject_code": subject.subject_code,
                "section": subject.section,
                "teacher_id": teacher_id,
            })
            .execute()
        )

        return response.data[0]

    except HTTPException:
        raise

    except APIError:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to create subject."
        )


# 2. Get all subjects created by the logged-in teacher
@router.get("/")
def get_my_subjects(
    current_teacher: dict = Depends(get_current_teacher),
):
    supabase = get_supabase()

    try:
        response = (
            supabase.table("subjects")
            .select("subject_id, name, subject_code, section, teacher_id")
            .eq("teacher_id", current_teacher["teacher_id"])
            .execute()
        )

        return {"subjects": response.data}

    except APIError:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to retrieve subjects."
        )


# 3. Get details of a particular subject
@router.get("/{subject_id}")
def get_subject(
    subject_id: int,
    current_teacher: dict = Depends(get_current_teacher),
):
    supabase = get_supabase()

    try:
        response = (
            supabase.table("subjects")
            .select("subject_id, name, subject_code, section, teacher_id")
            .eq("subject_id", subject_id)
            .eq("teacher_id", current_teacher["teacher_id"])
            .execute()
        )

        if not response.data:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Subject not found."
            )

        return response.data[0]

    except HTTPException:
        raise

    except APIError:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to retrieve subject details."
        )


# 4. Get students enrolled in a particular subject
@router.get("/{subject_id}/students")
def get_subject_students(
    subject_id: int,
    current_teacher: dict = Depends(get_current_teacher),
):
    supabase = get_supabase()

    try:
        # First verify that this subject belongs to the logged-in teacher
        subject_response = (
            supabase.table("subjects")
            .select("subject_id")
            .eq("subject_id", subject_id)
            .eq("teacher_id", current_teacher["teacher_id"])
            .execute()
        )

        if not subject_response.data:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Subject not found."
            )

        # Get student IDs enrolled in this subject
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
            return {"students": []}

        # Fetch student details
        students_response = (
            supabase.table("students")
            .select("student_id, name")
            .in_("student_id", student_ids)
            .execute()
        )

        return {"students": students_response.data}

    except HTTPException:
        raise

    except APIError:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to retrieve enrolled students."
        )
