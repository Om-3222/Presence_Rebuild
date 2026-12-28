
from datetime import datetime, timedelta, timezone

import bcrypt
from fastapi.security import HTTPBearer
from jose import jwt

from app.core.config import settings


# Shared authentication scheme
bearer_scheme = HTTPBearer(auto_error=False)


# 1. Hash a password
def hash_password(password: str) -> str:
    """
    Hash a password using bcrypt.
    """

    salt = bcrypt.gensalt()

    hashed_password = bcrypt.hashpw(
        password.encode("utf-8"),
        salt,
    )

    return hashed_password.decode("utf-8")


# 2. Verify a password
def verify_password(
    plain_password: str,
    hashed_password: str,
) -> bool:
    """
    Verify a plain password against its bcrypt hash.
    """

    return bcrypt.checkpw(
        plain_password.encode("utf-8"),
        hashed_password.encode("utf-8"),
    )


# 3. Create an access token
def create_access_token(
    subject_id: int,
    role: str,
    expires_delta: timedelta = timedelta(hours=1),
) -> str:
    """
    Create an access token for a teacher or student.
    """

    now = datetime.now(timezone.utc)

    payload = {
        "sub": str(subject_id),
        "role": role,
        "iat": now,
        "exp": now + expires_delta,
    }

    return jwt.encode(
        payload,
        settings.jwt_secret_key,
        algorithm=settings.jwt_algorithm,
    )
