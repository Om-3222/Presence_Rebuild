import {
  ApiError,
  clearStoredAuth,
  del,
  get,
  getStoredAuth,
  post,
  setStoredAuth,
  type AuthRole,
} from './axiosConfig';

export { ApiError, clearStoredAuth, getStoredAuth, setStoredAuth, type AuthRole };

// ---------- Types matching backend responses ----------

export interface BackendTeacherAuthResponse {
  teacher_id: number;
  name: string;
  username: string;
  access_token: string;
  token_type: string;
}

export interface BackendTeacherProfile {
  teacher_id: number;
  name: string;
  username: string;
}

export interface BackendStudentProfile {
  student_id: number;
  name: string;
}

export interface BackendStudentRegisterResponse {
  message: string;
  student_id: number;
  name: string;
}

export interface BackendStudentLoginResponse {
  message: string;
  access_token: string;
  token_type: string;
  student: BackendStudentProfile;
  similarity: number;
}

export interface BackendSubject {
  subject_id: number;
  name: string;
  subject_code: string;
  section: string;
  teacher_id: number | null;
  teacher_username?: string | null;
}

export interface BackendAttendanceSession {
  session_id: number;
  subject_id: number;
  teacher_id: number;
  start_time: string;
  end_time: string;
  status: string;
  created_at?: string;
}

export interface BackendPreviewAttendanceItem {
  student_id: number;
  name: string;
  is_present: boolean;
  similarity: number | null;
}

export interface BackendPreviewUnmatchedFace {
  face_id: number;
  photo_index: number;
  face_index: number;
}

export interface BackendAttendancePreviewResponse {
  subject: {
    subject_id: number;
    name: string;
    subject_code: string;
    section: string;
  };
  preview: {
    total_photos: number;
    total_faces_detected: number;
    total_matched_students: number;
    total_unmatched_faces: number;
    attendance: BackendPreviewAttendanceItem[];
    unmatched_faces: BackendPreviewUnmatchedFace[];
  };
}

export interface BackendStudentVoiceEnrollResponse {
  message: string;
  student_id: number;
}

export interface BackendVoicePreviewAttendanceItem {
  student_id: number;
  name: string;
  is_present: boolean;
  matched_segments: number;
  similarity: number | null;
}

export interface BackendVoiceAttendancePreviewResponse {
  subject: {
    subject_id: number;
    subject_name?: string;
    name?: string;
    subject_code?: string;
    section?: string;
  };
  preview: {
    total_segments: number;
    attendance: BackendVoicePreviewAttendanceItem[];
  };
}

export interface BackendConfirmAttendanceResponse {
  message: string;
  session_id: number;
  students_recorded: number;
}

export interface BackendTeacherAttendanceLog {
  student_id: number;
  is_present: boolean;
  timestamp: string;
}

export interface BackendTeacherAttendanceSessionItem {
  session_id: number;
  subject_id: number;
  start_time: string;
  end_time: string;
  created_at: string;
  status: string;
  attendance_logs: BackendTeacherAttendanceLog[];
}

export interface BackendStudentAttendanceHistoryItem {
  id: number;
  session_id: number;
  student_id: number;
  is_present: boolean;
  timestamp: string;
  attendance_sessions: {
    session_id: number;
    subject_id: number;
    start_time: string;
    end_time: string;
    created_at: string;
    status: string;
  };
}

// ---------- Health ----------

export const checkHealth = () =>
  get<{ status: string; service: string }>('/health');

// ---------- Teachers ----------

export const registerTeacher = (input: {
  name: string;
  username: string;
  password: string;
}) => post<BackendTeacherAuthResponse>('/api/teachers/register', input);

export const loginTeacher = (input: { username: string; password: string }) =>
  post<BackendTeacherAuthResponse>('/api/teachers/login', input);

export const getTeacherProfile = () =>
  get<BackendTeacherProfile>('/api/teachers/me', { requiresAuth: true });

// ---------- Students ----------

export const registerStudent = (input: {
  name: string;
  consent: boolean;
  image: File | Blob;
}) => {
  const form = new FormData();
  form.append('name', input.name);
  form.append('consent', String(input.consent));
  form.append(
    'image',
    input.image instanceof File
      ? input.image
      : new File([input.image], 'face.jpg', { type: input.image.type || 'image/jpeg' }),
  );
  return post<BackendStudentRegisterResponse>('/api/students/register', form);
};

export const loginStudent = (image: File | Blob) => {
  const form = new FormData();
  form.append(
    'image',
    image instanceof File
      ? image
      : new File([image], 'face.jpg', { type: image.type || 'image/jpeg' }),
  );
  return post<BackendStudentLoginResponse>('/api/students/login', form);
};

export const getStudentProfile = () =>
  get<BackendStudentProfile>('/api/students/me', { requiresAuth: true });

export const enrollStudentVoice = (audio: File) => {
  const form = new FormData();
  form.append('audio', audio);
  return post<BackendStudentVoiceEnrollResponse>(
    '/api/students/voice/enroll',
    form,
    { requiresAuth: true },
  );
};

// ---------- Teacher Subjects ----------

export const createTeacherSubject = (input: {
  name: string;
  subject_code: string;
  section: string;
}) =>
  post<BackendSubject>('/api/teacher/subjects/', input, { requiresAuth: true });

export const getTeacherSubjects = () =>
  get<{ subjects: BackendSubject[] }>('/api/teacher/subjects/', {
    requiresAuth: true,
  });

export const getTeacherSubject = (subjectId: number) =>
  get<BackendSubject>(`/api/teacher/subjects/${subjectId}`, {
    requiresAuth: true,
  });

export const getTeacherSubjectStudents = (subjectId: number) =>
  get<{ students: BackendStudentProfile[] }>(
    `/api/teacher/subjects/${subjectId}/students`,
    { requiresAuth: true },
  );

// ---------- Student Subjects ----------

export const joinStudentSubject = (subjectCode: string) =>
  post<{ message: string; subject: BackendSubject }>(
    '/api/student/subjects/join',
    null,
    {
      requiresAuth: true,
      params: { subject_code: subjectCode.trim().toUpperCase() },
    },
  );

export const getStudentSubjects = () =>
  get<{ subjects: BackendSubject[] }>('/api/student/subjects/', {
    requiresAuth: true,
  });

export const getAvailableStudentSubjects = () =>
  get<{ subjects: BackendSubject[] }>('/api/student/subjects/available', {
    requiresAuth: true,
  });

export const getStudentSubject = (subjectId: number) =>
  get<BackendSubject>(`/api/student/subjects/${subjectId}`, {
    requiresAuth: true,
  });

export const leaveStudentSubject = (subjectId: number) =>
  del<{ message: string }>(`/api/student/subjects/${subjectId}`, {
    requiresAuth: true,
  });

// ---------- Teacher Attendance ----------

export const previewAttendance = (input: {
  subject_id: number;
  photos: File[];
}) => {
  const form = new FormData();
  form.append('subject_id', String(input.subject_id));
  for (const photo of input.photos) {
    form.append('photos', photo);
  }
  return post<BackendAttendancePreviewResponse>(
    '/api/teacher/attendance/preview',
    form,
    { requiresAuth: true },
  );
};

export const previewVoiceAttendance = (input: {
  subject_id: number;
  audio: File;
}) => {
  const form = new FormData();
  form.append('subject_id', String(input.subject_id));
  form.append('audio', input.audio);
  return post<BackendVoiceAttendancePreviewResponse>(
    '/api/teacher/attendance/voice/preview',
    form,
    { requiresAuth: true },
  );
};

export const confirmAttendance = (input: {
  subject_id: number;
  start_time: string;
  end_time: string;
  attendance: Array<{ student_id: number; is_present: boolean }>;
}) =>
  post<BackendConfirmAttendanceResponse>(
    '/api/teacher/attendance/confirm',
    input,
    { requiresAuth: true },
  );

export const getTeacherAttendanceSessions = (subjectId?: number) =>
  get<{ sessions: BackendTeacherAttendanceSessionItem[] }>(
    '/api/teacher/attendance/sessions',
    {
      requiresAuth: true,
      params: subjectId !== undefined ? { subject_id: subjectId } : undefined,
    },
  );

// ---------- Student Attendance ----------

export const getStudentAttendanceHistory = () =>
  get<{ attendance_history: BackendStudentAttendanceHistoryItem[] }>(
    '/api/student/attendance/history',
    { requiresAuth: true },
  );
