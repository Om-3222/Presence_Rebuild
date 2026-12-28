import { create } from 'zustand';
import {
  ApiError,
  getAvailableStudentSubjects,
  getStudentAttendanceHistory,
  getStudentSubjects,
  joinStudentSubject,
  leaveStudentSubject,
} from '../api/client';
import type { StudentSubjectProgress, Subject } from '../types';
import { formatShortDate } from '../utils/attendance';
import { mapBackendSubject } from './mappers';
import { useUiStore } from './useUiStore';

function formatTimeRange(startIso: string, endIso: string): string {
  const fmt = (iso: string) =>
    new Date(iso).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
  return `${fmt(startIso)} – ${fmt(endIso)}`;
}

interface StudentState {
  subjects: Subject[];
  availableSubjects: Subject[];
  studentProgress: Record<string, StudentSubjectProgress>;

  loadSubjects: () => Promise<string[]>;
  loadAvailableSubjects: () => Promise<void>;
  loadAttendanceHistory: () => Promise<void>;
  joinSubject: (subjectCode: string) => Promise<Subject>;
  leaveSubject: (subjectId: string) => Promise<void>;
  reset: () => void;
}

export const useStudentStore = create<StudentState>((set, get) => ({
  subjects: [],
  availableSubjects: [],
  studentProgress: {},

  loadSubjects: async () => {
    const [subjectsRes] = await Promise.all([
      getStudentSubjects(),
      get().loadAvailableSubjects(),
      get().loadAttendanceHistory(),
    ]);
    const mapped = subjectsRes.subjects.map((s) => mapBackendSubject(s));
    set({ subjects: mapped });
    return mapped.map((s) => s.id);
  },

  loadAvailableSubjects: async () => {
    try {
      const res = await getAvailableStudentSubjects();
      set({
        availableSubjects: res.subjects.map((s) => mapBackendSubject(s)),
      });
    } catch {
      // Keep existing availableSubjects if request fails
    }
  },

  loadAttendanceHistory: async () => {
    try {
      const res = await getStudentAttendanceHistory();
      const grouped: Record<string, StudentSubjectProgress> = {};

      for (const item of res.attendance_history) {
        const session = item.attendance_sessions;
        if (!session) continue;

        const subjectId = String(session.subject_id);
        if (!grouped[subjectId]) {
          grouped[subjectId] = {
            subjectId,
            attended: 0,
            total: 0,
            history: [],
          };
        }

        const bucket = grouped[subjectId];
        bucket.total += 1;
        if (item.is_present) {
          bucket.attended += 1;
        }

        const { dateLabel } = formatShortDate(new Date(session.start_time));
        bucket.history.push({
          id: String(item.id),
          dateLabel,
          timeRange: formatTimeRange(session.start_time, session.end_time),
          status: item.is_present ? 'present' : 'absent',
        });
      }

      set({ studentProgress: grouped });
    } catch {
      // Keep existing progress if history endpoint fails
    }
  },

  joinSubject: async (subjectCode) => {
    const res = await joinStudentSubject(subjectCode);
    const newSubject = mapBackendSubject(res.subject);
    set((state) => ({
      subjects: state.subjects.some((s) => s.id === newSubject.id)
        ? state.subjects
        : [...state.subjects, newSubject],
      availableSubjects: state.availableSubjects.filter(
        (s) => s.id !== newSubject.id,
      ),
    }));
    useUiStore.getState().pushToast(`Joined ${newSubject.code} · ${newSubject.name}`);
    await Promise.all([
      get().loadAvailableSubjects(),
      get().loadAttendanceHistory(),
    ]);
    return newSubject;
  },

  leaveSubject: async (subjectId) => {
    const leaving = get().subjects.find((s) => s.id === subjectId);
    try {
      const res = await leaveStudentSubject(Number(subjectId));
      set((state) => {
        const nextProgress = { ...state.studentProgress };
        delete nextProgress[subjectId];
        return {
          subjects: state.subjects.filter((s) => s.id !== subjectId),
          studentProgress: nextProgress,
        };
      });
      useUiStore
        .getState()
        .pushToast(leaving ? `Left ${leaving.code}` : res.message, 'info');
      await get().loadAvailableSubjects();
    } catch (err) {
      const msg =
        err instanceof ApiError ? err.detail : 'Unable to leave the subject.';
      useUiStore.getState().pushToast(msg, 'error');
      throw err;
    }
  },

  reset: () =>
    set({ subjects: [], availableSubjects: [], studentProgress: {} }),
}));
