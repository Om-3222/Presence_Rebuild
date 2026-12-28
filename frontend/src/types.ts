export type ThemeMode = 'light' | 'dark';

export type UserRole = 'teacher' | 'student';

export type TeacherView =
  | 'dashboard'
  | 'take-attendance'
  | 'review-attendance'
  | 'subjects'
  | 'subject-details'
  | 'records'
  | 'session-details';

export type StudentView = 'dashboard' | 'available-subjects' | 'subject-details';

export type AppRoute =
  | { kind: 'landing' }
  | { kind: 'teacher-auth' }
  | { kind: 'teacher'; view: TeacherView; subjectId?: string; sessionId?: string }
  | { kind: 'student-face-login' }
  | { kind: 'student-register' }
  | { kind: 'student'; view: StudentView; subjectId?: string };

export interface TeacherProfile {
  id?: number;
  name: string;
  username: string;
  department?: string;
}

export interface StudentProfile {
  id: string;
  name: string;
  rollId: string;
  faceVerified: boolean;
  consentGiven: boolean;
  enrolledSubjectIds: string[];
}

export interface SubjectStudentSummary {
  studentId: string;
  name: string;
  rollId: string;
  faceVerified: boolean;
  attendancePct: number;
}

export interface Subject {
  id: string;
  name: string;
  code: string;
  section: string;
  joinCode: string;
  teacherName: string;
  enrolledCount: number;
  avgAttendance: number;
  roster: SubjectStudentSummary[];
}

export type AttendanceStatus = 'present' | 'absent';

export interface SessionRosterEntry {
  studentId: string;
  name: string;
  rollId: string;
  status: AttendanceStatus;
  confidence?: number;
}

export interface AttendanceSession {
  id: string;
  subjectId: string;
  subjectCode: string;
  subjectName: string;
  section: string;
  dateLabel: string;
  isoDate: string;
  timeRange: string;
  presentCount: number;
  absentCount: number;
  totalCount: number;
  photosCount: number;
  roster: SessionRosterEntry[];
}

export interface ClassroomPhoto {
  id: string;
  name: string;
  url: string;
  sizeBytes?: number;
  file?: File;
}

export interface UnmatchedFace {
  id: string;
  faceId: number;
  photoIndex: number;
  faceIndex: number;
  photoLabel: string;
  thumbnailUrl?: string;
  resolvedStatus: 'pending' | 'assigned' | 'skipped';
  assignedStudentId?: string;
}

export interface ReviewDraft {
  sessionId?: number;
  mode?: 'face' | 'voice';
  subjectId: string;
  subjectCode: string;
  subjectName: string;
  section: string;
  startTimeIso: string;
  endTimeIso: string;
  dateLabel: string;
  timeRange: string;
  photos: ClassroomPhoto[];
  entries: SessionRosterEntry[];
  unmatchedFaces: UnmatchedFace[];
  totalEnrolled: number;
  totalFacesDetected: number;
  totalSegments?: number;
  basePresentOffset: number;
  baseAbsentOffset: number;
}

export interface StudentSubjectProgress {
  subjectId: string;
  attended: number;
  total: number;
  history: Array<{
    id: string;
    dateLabel: string;
    timeRange: string;
    status: AttendanceStatus;
  }>;
}

export interface ToastMessage {
  id: string;
  tone: 'success' | 'error' | 'info';
  text: string;
}

export interface AppState {
  theme: ThemeMode;
  teacher: TeacherProfile;
  student: StudentProfile;
  subjects: Subject[];
  sessions: AttendanceSession[];
  studentProgress: Record<string, StudentSubjectProgress>;
}
