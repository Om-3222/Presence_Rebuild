# Presence

AI-powered classroom attendance application built with **FastAPI**, **Supabase**, **InsightFace**, and **React + TypeScript + Vite**.

- **Teachers** can register/sign in, create subjects, capture or upload classroom photos, run face-recognition attendance previews, review/adjust matches, confirm sessions, and export CSV records.
- **Students** can register and sign in with face recognition, browse available subjects, join/leave subjects, and view their attendance percentage and session history.

---

## Tech Stack

### Backend (`backend/`)
- **FastAPI** (`uvicorn`)
- **Supabase** (PostgreSQL + RPC via server-side service-role key)
- **InsightFace / OpenCV / NumPy** for face embedding extraction and matching
- **JWT (`python-jose`)** & **bcrypt** for authentication

### Frontend (`frontend/`)
- **React 19**, **TypeScript**, **Vite**, **Tailwind CSS v4**
- **React Router (`react-router-dom`)** for URL-based routing
- **Zustand** for state management (`useAuthStore`, `useTeacherStore`, `useStudentStore`, `useUiStore`)
- **Axios** (`axiosConfig.ts` + `client.ts`) with request/response interceptors

---

## Project Structure

```text
Presence-Rebuild/
├── backend/
│   ├── app/
│   │   ├── core/          # Config, JWT/bcrypt security, teacher & student auth dependencies
│   │   ├── db/            # Supabase client
│   │   ├── routers/       # health, teachers, students, teacher_subjects, student_subjects, teacher_attendance, student_attendance
│   │   ├── schemas/       # Pydantic schemas
│   │   └── services/      # face_service, attendance_service
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── public/            # favicon.svg and static assets
│   ├── src/
│   │   ├── api/           # axiosConfig.ts & typed API client.ts
│   │   ├── components/    # AppShell, Modal, ConfirmDialog, CreateSubjectModal, JoinSubjectModal, etc.
│   │   ├── portals/       # TeacherPortal, StudentPortal
│   │   ├── screens/       # LandingScreen, student/*, teacher/*
│   │   ├── store/         # Zustand stores
│   │   └── utils/         # Attendance helpers, CSV builders, unit tests
│   ├── package.json
│   ├── vite.config.ts
│   └── .env.example
└── README.md
```

---

## Getting Started

### 1. Backend Setup

Requirements: **Python 3.10+** and an existing Supabase project with the Presence schema.

```bash
cd backend
python -m venv .venv
```

Activate the virtual environment:

```powershell
# Windows PowerShell
.venv\Scripts\Activate.ps1
```

```bash
# macOS / Linux
source .venv/bin/activate
```

Install dependencies and configure environment variables:

```bash
pip install -r requirements.txt
cp .env.example .env
```

Edit `backend/.env` with your Supabase Project URL, Supabase service-role key, and JWT secret key, then start the API:

```bash
uvicorn app.main:app --reload
```

- Health check: http://127.0.0.1:8000/health
- Interactive API docs: http://127.0.0.1:8000/docs

### 2. Frontend Setup

Requirements: **Node.js 18+**.

```bash
cd frontend
npm install --legacy-peer-deps
cp .env.example .env
npm run dev
```

The Vite dev server runs on **http://localhost:3000** and proxies `/api` and `/health` requests to `http://127.0.0.1:8000` (configurable via `VITE_API_TARGET` or `VITE_API_BASE_URL`).

### Frontend Scripts

```bash
npm run dev      # Start Vite dev server on port 3000
npm run lint     # Run TypeScript typecheck (tsc --noEmit)
npm run build    # Build production bundle to dist/
```

Run unit tests:

```bash
npx tsx --test src/utils/attendance.test.ts
```

---

## API Overview

| Area | Method & Endpoint | Purpose |
| --- | --- | --- |
| Health | `GET /health` | Service health check |
| Teachers | `POST /api/teachers/register` | Register a teacher account |
| Teachers | `POST /api/teachers/login` | Teacher login (returns JWT) |
| Teachers | `GET /api/teachers/me` | Get authenticated teacher profile |
| Teacher Subjects | `POST /api/teacher/subjects/` | Create a subject |
| Teacher Subjects | `GET /api/teacher/subjects/` | List teacher's subjects |
| Teacher Subjects | `GET /api/teacher/subjects/{subject_id}` | Get subject details |
| Teacher Subjects | `GET /api/teacher/subjects/{subject_id}/students` | List enrolled students |
| Teacher Attendance | `POST /api/teacher/attendance/preview` | Run face recognition preview on classroom photos |
| Teacher Attendance | `POST /api/teacher/attendance/confirm` | Save confirmed attendance session |
| Teacher Attendance | `GET /api/teacher/attendance/sessions` | List confirmed attendance sessions & logs |
| Students | `POST /api/students/register` | Register a student with face photo & consent |
| Students | `POST /api/students/login` | Face-recognition student login (returns JWT) |
| Students | `GET /api/students/me` | Get authenticated student profile |
| Student Subjects | `GET /api/student/subjects/` | List enrolled subjects |
| Student Subjects | `GET /api/student/subjects/available` | List subjects available to join |
| Student Subjects | `GET /api/student/subjects/{subject_id}` | Get enrolled subject details |
| Student Subjects | `POST /api/student/subjects/join` | Join a subject by `subject_code` |
| Student Subjects | `DELETE /api/student/subjects/{subject_id}` | Leave an enrolled subject |
| Student Attendance | `GET /api/student/attendance/history` | Get student's confirmed attendance history |

---

## Security

- Never commit `.env` files (`backend/.env` or `frontend/.env`).
- Never expose the Supabase service-role key in frontend code.
- Student biometric registration requires explicit `consent` and validates image type (`JPEG`, `PNG`, `WebP`) and size (max `5 MB`).
