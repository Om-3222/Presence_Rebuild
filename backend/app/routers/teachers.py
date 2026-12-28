from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel, Field
from postgrest.exceptions import APIError

from app.core.security import create_access_token, hash_password, verify_password
from app.db.supabase import get_supabase
from fastapi import Depends
from app.core.teacher_auth import get_current_teacher

router = APIRouter()


class TeacherRegister(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    username: str = Field(min_length=3, max_length=80)
    password: str = Field(min_length=8, max_length=72)


class TeacherLogin(BaseModel):
    username: str = Field(min_length=1, max_length=80)
    password: str = Field(min_length=1, max_length=72)


@router.post("/register", status_code=status.HTTP_201_CREATED)
def register_teacher(data: TeacherRegister):
    db = get_supabase()
    username = data.username.strip()

    if not username:
        raise HTTPException(status_code=422, detail="Username cannot be blank.")

    try:
        existing = (
            db.table("teachers")
            .select("teacher_id")
            .eq("username", username)
            .limit(1)
            .execute()
        )
        if existing.data:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="That username is already registered.",
            )

        password_hash = hash_password(data.password)
        created = (
            db.table("teachers")
            .insert(
                {
                    "name": data.name.strip(),
                    "username": username,
                    "password": password_hash,
                }
            )
            .execute()
        )
    except HTTPException:
        raise
    except APIError as exc:
        # The database's unique constraint remains the final protection against races.
        if "duplicate" in str(exc).lower() or "unique" in str(exc).lower():
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="That username is already registered.",
            ) from exc
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database request failed.",
        ) from exc

    if not created.data:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Teacher could not be created.",
        )

    teacher = created.data[0]
    access_token = create_access_token(
        subject_id=teacher["teacher_id"],
        role="teacher",
    )

    return {
        "teacher_id": teacher["teacher_id"],
        "name": teacher["name"],
        "username": teacher["username"],
        "access_token": access_token,
        "token_type": "bearer",
    }


@router.post("/login")
def login_teacher(data: TeacherLogin):
    try:
        # match user name
        result = (
            get_supabase()
            .table("teachers")
            .select("teacher_id,name,username,password")
            .eq("username", data.username.strip())
            .limit(1)
            .execute()
        )
    # if the data API does not work
    except APIError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database request failed.",
        ) from exc

    # compare password
    if not result.data or not verify_password(data.password, result.data[0]["password"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid username or password.",
        )

    teacher = result.data[0]
    access_token = create_access_token(
        subject_id=teacher["teacher_id"],
        role="teacher",
    )   

    return {
        "teacher_id": teacher["teacher_id"],
        "name": teacher["name"],
        "username": teacher["username"],
        "access_token": access_token,
        "token_type": "bearer",
    }

@router.get("/me")
def get_my_profile(
    current_teacher: dict = Depends(get_current_teacher),
):
    return current_teacher