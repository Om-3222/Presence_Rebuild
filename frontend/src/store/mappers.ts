import type { BackendSubject } from '../api/client';
import type { Subject } from '../types';

export function mapBackendSubject(
  raw: BackendSubject,
  fallbackTeacherName = '',
): Subject {
  return {
    id: String(raw.subject_id),
    name: raw.name,
    code: raw.subject_code,
    section: raw.section || 'N/A',
    joinCode: raw.subject_code,
    teacherName: raw.teacher_username || fallbackTeacherName || 'Teacher',
    enrolledCount: 0,
    avgAttendance: 0,
    roster: [],
  };
}
