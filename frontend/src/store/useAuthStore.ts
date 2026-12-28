import { create } from 'zustand';
import {
  clearStoredAuth,
  getStoredAuth,
  getStudentProfile,
  getTeacherProfile,
} from '../api/client';
import type { StudentProfile, TeacherProfile } from '../types';
import { useStudentStore } from './useStudentStore';
import { useTeacherStore } from './useTeacherStore';
import { useUiStore } from './useUiStore';

const EMPTY_TEACHER: TeacherProfile = { name: '', username: '' };
const EMPTY_STUDENT: StudentProfile = {
  id: '',
  name: '',
  rollId: '',
  faceVerified: false,
  consentGiven: false,
  enrolledSubjectIds: [],
};

interface AuthState {
  authInitialized: boolean;
  teacher: TeacherProfile;
  student: StudentProfile;

  restoreSession: () => Promise<void>;
  handleTeacherAuthenticated: (
    profile: TeacherProfile,
    isNewAccount: boolean,
  ) => Promise<void>;
  handleStudentAuthenticated: (profile: StudentProfile) => Promise<void>;
  signOut: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  authInitialized: false,
  teacher: EMPTY_TEACHER,
  student: EMPTY_STUDENT,

  restoreSession: async () => {
    const stored = getStoredAuth();
    if (!stored) {
      set({ authInitialized: true });
      return;
    }

    try {
      if (stored.role === 'teacher') {
        const profile = await getTeacherProfile();
        set({
          teacher: {
            id: profile.teacher_id,
            name: profile.name,
            username: profile.username,
          },
        });
        await useTeacherStore.getState().loadSubjects(profile.name);
      } else {
        const profile = await getStudentProfile();
        const enrolledIds = await useStudentStore.getState().loadSubjects();
        set({
          student: {
            id: String(profile.student_id),
            name: profile.name,
            rollId: `#${profile.student_id}`,
            faceVerified: true,
            consentGiven: true,
            enrolledSubjectIds: enrolledIds,
          },
        });
      }
    } catch {
      clearStoredAuth();
    } finally {
      set({ authInitialized: true });
    }
  },

  handleTeacherAuthenticated: async (profile, isNewAccount) => {
    set({ teacher: profile });
    if (isNewAccount) {
      useUiStore.getState().pushToast('Teacher account created');
    }
    try {
      await useTeacherStore.getState().loadSubjects(profile.name);
    } catch {
      useUiStore.getState().pushToast('Could not load subjects from server', 'error');
    }
  },

  handleStudentAuthenticated: async (profile) => {
    set({ student: profile });
    try {
      const enrolledIds = await useStudentStore.getState().loadSubjects();
      set((state) => ({
        student: { ...state.student, enrolledSubjectIds: enrolledIds },
      }));
    } catch {
      useUiStore.getState().pushToast('Could not load enrolled subjects', 'error');
    }
  },

  signOut: () => {
    clearStoredAuth();
    useTeacherStore.getState().reset();
    useStudentStore.getState().reset();
    useUiStore.getState().resetModals();
    set({
      teacher: EMPTY_TEACHER,
      student: EMPTY_STUDENT,
    });
  },
}));
