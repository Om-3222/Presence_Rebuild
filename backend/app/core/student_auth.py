
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials
from jose import JWTError, jwt
from postgrest.exceptions import APIError

from app.core.config import settings
from app.core.security import bearer_scheme
from app.db.supabase import get_supabase


def get_current_student(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
):
    unauthorized = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Invalid or expired authentication token.",
        headers={"WWW-Authenticate": "Bearer"},
    )

    if credentials is None:
        raise unauthorized

    try:
        payload = jwt.decode(
            credentials.credentials,
            settings.jwt_secret_key,
            algorithms=[settings.jwt_algorithm],
        )

        if payload.get("role") != "student":
            raise unauthorized

        student_id = int(payload.get("sub"))

    except (JWTError, TypeError, ValueError):
        raise unauthorized

    try:
        result = (
            get_supabase()
            .table("students")
            .select("student_id,name")
            .eq("student_id", student_id)
            .limit(1)
            .execute()
        )

    except APIError as error:
        raise HTTPException(
            status_code=503,
            detail="Database request failed.",
        ) from error

    if not result.data:
        raise unauthorized

    return result.data[0]
