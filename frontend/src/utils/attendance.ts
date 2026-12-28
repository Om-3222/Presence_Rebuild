import type { AttendanceSession, SessionRosterEntry, Subject } from '../types';

const JOIN_CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const MAX_PHOTOS_COUNT = 10;

export function generateJoinCode(existingCodes: string[] = []): string {
  const used = new Set(existingCodes.map((c) => c.toUpperCase()));
  for (let attempt = 0; attempt < 50; attempt += 1) {
    let code = '';
    for (let i = 0; i < 6; i += 1) {
      const idx = Math.floor(Math.random() * JOIN_CODE_CHARS.length);
      code += JOIN_CODE_CHARS[idx];
    }
    if (!used.has(code)) return code;
  }
  return `N${Date.now().toString(36).slice(-5).toUpperCase()}`;
}

export interface SubjectValidationResult {
  valid: boolean;
  errors: {
    name?: string;
    code?: string;
    section?: string;
  };
}

export function validateSubjectForm(input: {
  name: string;
  code: string;
  section: string;
}): SubjectValidationResult {
  const errors: SubjectValidationResult['errors'] = {};
  const trimmedName = input.name.trim();
  const trimmedCode = input.code.trim();
  const trimmedSection = input.section.trim();

  if (!trimmedName) {
    errors.name = 'Enter a subject name.';
  } else if (trimmedName.length < 3) {
    errors.name = 'Subject name must be at least 3 characters.';
  } else if (trimmedName.length > 100) {
    errors.name = 'Subject name must be 100 characters or fewer.';
  }

  if (!trimmedCode) {
    errors.code = 'Enter a subject code (e.g. CS-402).';
  } else if (trimmedCode.length > 30 || !/^[A-Za-z0-9-]+$/.test(trimmedCode)) {
    errors.code = 'Use letters, numbers, or hyphens (e.g. CS-402 or CS301).';
  }

  if (!trimmedSection) {
    errors.section = 'Enter a section (e.g. Section A).';
  } else if (trimmedSection.length > 30) {
    errors.section = 'Section must be 30 characters or fewer.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export type JoinCodeCheck =
  | { status: 'valid'; subject: Subject }
  | { status: 'invalid'; message: string }
  | { status: 'already-enrolled'; subject: Subject; message: string };

export function validateJoinCode(
  rawCode: string,
  allSubjects: Subject[],
  enrolledSubjectIds: string[],
): JoinCodeCheck {
  const normalized = rawCode.trim().toUpperCase();
  if (!normalized) {
    return {
      status: 'invalid',
      message: 'Enter the subject code shared by your teacher.',
    };
  }
  const match = allSubjects.find(
    (s) => s.joinCode.toUpperCase() === normalized || s.code.toUpperCase() === normalized,
  );
  if (!match) {
    return {
      status: 'invalid',
      message: `No subject found for code "${normalized}". Check with your teacher.`,
    };
  }
  if (enrolledSubjectIds.includes(match.id)) {
    return {
      status: 'already-enrolled',
      subject: match,
      message: `You are already enrolled in ${match.code} · ${match.name}.`,
    };
  }
  return { status: 'valid', subject: match };
}

export interface PhotoValidationError {
  kind: 'invalid-type' | 'too-large' | 'too-many';
  message: string;
}

export function validatePhotoBatch(
  files: Array<{ name: string; type: string; size: number }>,
  existingCount: number,
): PhotoValidationError | null {
  if (existingCount + files.length > MAX_PHOTOS_COUNT) {
    return {
      kind: 'too-many',
      message: `You can analyse up to ${MAX_PHOTOS_COUNT} classroom photos per session.`,
    };
  }
  for (const file of files) {
    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      return {
        kind: 'invalid-type',
        message: `"${file.name}" is not a supported image. Upload JPG, PNG, or WebP files.`,
      };
    }
    if (file.size > MAX_PHOTO_BYTES) {
      return {
        kind: 'too-large',
        message: `"${file.name}" exceeds the 5 MB limit. Choose a smaller photo.`,
      };
    }
  }
  return null;
}

export function computeAttendancePct(attended: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((attended / total) * 100);
}

export function computeDraftCounts(
  entries: SessionRosterEntry[],
  basePresentOffset: number,
  baseAbsentOffset: number,
): { present: number; absent: number; total: number } {
  const presentInRoster = entries.filter((e) => e.status === 'present').length;
  const absentInRoster = entries.filter((e) => e.status === 'absent').length;
  const present = presentInRoster + basePresentOffset;
  const absent = absentInRoster + baseAbsentOffset;
  return {
    present,
    absent,
    total: present + absent,
  };
}

export function computeAverageAttendance(sessions: AttendanceSession[]): number {
  if (sessions.length === 0) return 0;
  const totalPresent = sessions.reduce((acc, s) => acc + s.presentCount, 0);
  const totalPossible = sessions.reduce((acc, s) => acc + s.totalCount, 0);
  if (totalPossible === 0) return 0;
  return Math.round((totalPresent / totalPossible) * 1000) / 10;
}

export type DateRangeFilter = '7d' | '30d' | 'semester' | 'all';

export function filterSessions(
  sessions: AttendanceSession[],
  filters: {
    subjectId: string;
    dateRange: DateRangeFilter;
    query: string;
  },
  referenceIsoDate = formatShortDate(new Date()).isoDate,
): AttendanceSession[] {
  const refMs = Date.parse(`${referenceIsoDate}T23:59:59Z`);
  const q = filters.query.trim().toLowerCase();

  return sessions.filter((session) => {
    if (filters.subjectId !== 'all' && session.subjectId !== filters.subjectId) {
      return false;
    }

    if (filters.dateRange === '7d' || filters.dateRange === '30d') {
      const days = filters.dateRange === '7d' ? 7 : 30;
      const sessionMs = Date.parse(`${session.isoDate}T00:00:00Z`);
      if (!Number.isNaN(refMs) && !Number.isNaN(sessionMs)) {
        const diffDays = (refMs - sessionMs) / (1000 * 60 * 60 * 24);
        if (diffDays > days) return false;
      }
    }

    if (q) {
      const haystack = `${session.subjectCode} ${session.subjectName} ${session.section} ${session.dateLabel} ${session.timeRange}`.toLowerCase();
      if (!haystack.includes(q)) return false;
    }

    return true;
  });
}

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildRecordsCsv(sessions: AttendanceSession[]): string {
  const header = ['Subject Code', 'Subject Name', 'Section', 'Date', 'Time', 'Present', 'Absent', 'Total', 'Attendance %'];
  const rows = sessions.map((s) => [
    s.subjectCode,
    s.subjectName,
    s.section,
    s.dateLabel,
    s.timeRange,
    s.presentCount,
    s.absentCount,
    s.totalCount,
    `${computeAttendancePct(s.presentCount, s.totalCount)}%`,
  ]);
  return [header, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\n');
}

export function buildSessionRosterCsv(session: AttendanceSession): string {
  const header = ['Subject', 'Section', 'Date', 'Time', 'Student Name', 'Roll ID', 'Status'];
  const rows = session.roster.map((entry) => [
    `${session.subjectCode} - ${session.subjectName}`,
    session.section,
    session.dateLabel,
    session.timeRange,
    entry.name,
    entry.rollId,
    entry.status === 'present' ? 'Present' : 'Absent',
  ]);
  return [header, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\n');
}

export function triggerCsvDownload(filename: string, csvContent: string): void {
  if (typeof window === 'undefined') return;
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function formatShortDate(date: Date = new Date()): { dateLabel: string; isoDate: string } {
  const day = date.getDate();
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const month = months[date.getMonth()];
  const year = date.getFullYear();
  const isoDate = `${year}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  return {
    dateLabel: `${day} ${month} ${year}`,
    isoDate,
  };
}

export function formatRelativeDateLabel(isoDate: string, dateLabel: string, timeRange: string): string {
  const startTime = timeRange.split('–')[0]?.trim() || timeRange;
  const now = new Date();
  const todayIso = formatShortDate(now).isoDate;
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const yesterdayIso = formatShortDate(yesterday).isoDate;

  if (isoDate === todayIso) return `Today, ${startTime}`;
  if (isoDate === yesterdayIso) return `Yesterday, ${startTime}`;
  const shortDate = dateLabel.replace(/\s+\d{4}$/, '');
  return `${shortDate}, ${startTime}`;
}
