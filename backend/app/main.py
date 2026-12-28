from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.routers import health, students, teachers, student_subjects, teacher_subjects, teacher_attendance, student_attendance

app = FastAPI(
    title="Presence API",
    version="0.1.0",
    description="Backend API for the Presence attendance application.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health.router, tags=["Health"])
app.include_router(
    teachers.router,
    prefix="/api/teachers",
    tags=["Teachers"],
)
app.include_router(
    students.router,
    prefix="/api/students",
    tags=["Students"],
)
app.include_router(
    student_subjects.router,
    prefix="/api/student/subjects",
    tags=["Student Subjects"]
)
app.include_router(
    teacher_subjects.router,
    prefix="/api/teacher/subjects",
    tags=["Teacher Subjects"]
)
app.include_router(
    teacher_attendance.router,
    prefix="/api/teacher/attendance",
    tags=["Teacher Attendance"],
)
app.include_router(
    student_attendance.router,
    prefix="/api/student/attendance",
    tags=["Student Attendance"],
)