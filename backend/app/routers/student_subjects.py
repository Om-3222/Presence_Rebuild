
from fastapi import APIRouter, Depends, HTTPException, status
from postgrest.exceptions import APIError

from app.core.student_auth import get_current_student
from app.db.supabase import get_supabase

router = APIRouter()


# 1. Join a subject using its subject code
@router.post("/join", status_code=status.HTTP_201_CREATED)
def join_subject(
    subject_code: str,
    current_student: dict = Depends(get_current_student),
):
    supabase = get_supabase()

    try:
        # Find the subject using its code
        subject_response = (
            supabase.table("subjects")
            .select("subject_id, name, subject_code, section, teacher_id")
            .eq("subject_code", subject_code.strip().upper())
            .execute()
        )

        if not subject_response.data:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Subject not found."
            )

        # For now, subject codes must identify exactly one subject
        if len(subject_response.data) > 1:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Multiple subjects have this code. Please contact your teacher."
            )

        subject = subject_response.data[0]
        student_id = current_student["student_id"]
        subject_id = subject["subject_id"]

        # Check whether the student has already joined
        existing = (
            supabase.table("subject_students")
            .select("student_id")
            .eq("student_id", student_id)
            .eq("subject_id", subject_id)
            .execute()
        )

        if existing.data:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="You have already joined this subject."
            )

        # Add the student-subject relationship
        supabase.table("subject_students").insert({
            "student_id": student_id,
            "subject_id": subject_id,
        }).execute()

        return {
            "message": "Successfully joined the subject.",
            "subject": subject,
        }

    except HTTPException:
        raise

    except APIError:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to join the subject."
        )



@router.get("/")
def get_my_subjects(
    current_student: dict = Depends(get_current_student),
):
    supabase = get_supabase()

    try:
        # Get all subject IDs belonging to this student
        enrollment_response = (
            supabase.table("subject_students")
            .select("subject_id")
            .eq("student_id", current_student["student_id"])
            .execute()
        )

        subject_ids = [
            item["subject_id"]
            for item in enrollment_response.data
        ]

        if not subject_ids:
            return {"subjects": []}

        # Fetch enrolled subjects
        subjects_response = (
            supabase.table("subjects")
            .select(
                "subject_id, name, subject_code, section, teacher_id"
            )
            .in_("subject_id", subject_ids)
            .execute()
        )

        subjects = subjects_response.data

        # Get unique teacher IDs
        teacher_ids = list({
            subject["teacher_id"]
            for subject in subjects
            if subject["teacher_id"] is not None
        })

        # Fetch teacher usernames
        teachers_response = (
            supabase.table("teachers")
            .select("teacher_id, username")
            .in_("teacher_id", teacher_ids)
            .execute()
        ) if teacher_ids else None

        teacher_map = {
            teacher["teacher_id"]: teacher["username"]
            for teacher in (teachers_response.data if teachers_response else [])
        }

        # Attach teacher username to each subject
        for subject in subjects:
            subject["teacher_username"] = teacher_map.get(
                subject["teacher_id"]
            )

        return {"subjects": subjects}

    except APIError:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to retrieve your subjects."
        )


@router.get("/available")
def get_available_subjects(
    current_student: dict = Depends(get_current_student),
):
    supabase = get_supabase()
    student_id = current_student["student_id"]

    try:
        # Get subjects the student has already joined
        enrollment_response = (
            supabase.table("subject_students")
            .select("subject_id")
            .eq("student_id", student_id)
            .execute()
        )

        enrolled_subject_ids = {
            item["subject_id"]
            for item in enrollment_response.data
        }

        # Fetch all available subjects
        subjects_response = (
            supabase.table("subjects")
            .select(
                "subject_id, name, subject_code, section, teacher_id"
            )
            .execute()
        )

        # Exclude subjects the student has already joined
        available_subjects = [
            subject
            for subject in subjects_response.data
            if subject["subject_id"] not in enrolled_subject_ids
        ]

        # Get teacher usernames
        teacher_ids = list({
            subject["teacher_id"]
            for subject in available_subjects
            if subject["teacher_id"] is not None
        })

        teachers_response = (
            supabase.table("teachers")
            .select("teacher_id, username")
            .in_("teacher_id", teacher_ids)
            .execute()
        ) if teacher_ids else None

        teacher_map = {
            teacher["teacher_id"]: teacher["username"]
            for teacher in (
                teachers_response.data if teachers_response else []
            )
        }

        # Attach teacher username to each subject
        for subject in available_subjects:
            subject["teacher_username"] = teacher_map.get(
                subject["teacher_id"]
            )

        return {
            "subjects": available_subjects
        }

    except APIError:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to retrieve available subjects."
        )


@router.get("/{subject_id}")
def get_subject(
    subject_id: int,
    current_student: dict = Depends(get_current_student),
):
    supabase = get_supabase()

    try:
        # Verify student enrollment
        enrollment_response = (
            supabase.table("subject_students")
            .select("subject_id")
            .eq("student_id", current_student["student_id"])
            .eq("subject_id", subject_id)
            .execute()
        )

        if not enrollment_response.data:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Subject not found in your enrolled subjects."
            )

        # Fetch subject details
        subject_response = (
            supabase.table("subjects")
            .select(
                "subject_id, name, subject_code, section, teacher_id"
            )
            .eq("subject_id", subject_id)
            .execute()
        )

        if not subject_response.data:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Subject not found."
            )

        subject = subject_response.data[0]

        # Fetch teacher username
        teacher_username = None

        if subject["teacher_id"] is not None:
            teacher_response = (
                supabase.table("teachers")
                .select("username")
                .eq("teacher_id", subject["teacher_id"])
                .execute()
            )

            if teacher_response.data:
                teacher_username = teacher_response.data[0]["username"]

        subject["teacher_username"] = teacher_username

        return subject

    except HTTPException:
        raise

    except APIError:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to retrieve subject details."
        )


@router.delete("/{subject_id}")
async def leave_subject(
    subject_id: int,
    current_student: dict = Depends(get_current_student),
):
    supabase = get_supabase()

    student_id = current_student["student_id"]

    try:
        # Check whether the student is enrolled
        enrollment = (
            supabase.table("subject_students")
            .select("subject_id")
            .eq("subject_id", subject_id)
            .eq("student_id", student_id)
            .execute()
        )

        if not enrollment.data:
            raise HTTPException(
                status_code=404,
                detail="You are not enrolled in this subject.",
            )

        # Remove the student's enrolment
        supabase.table("subject_students").delete().eq(
            "subject_id", subject_id
        ).eq(
            "student_id", student_id
        ).execute()

        return {
            "message": "You have successfully left the subject."
        }

    except APIError:
        raise HTTPException(
            status_code=500,
            detail="Unable to leave the subject.",
        )

