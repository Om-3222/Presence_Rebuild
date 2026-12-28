import { create } from 'zustand';
import type { Subject, ThemeMode, ToastMessage } from '../types';

const THEME_STORAGE_KEY = 'presence-theme-v1';

function loadInitialTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'light';
  return window.localStorage.getItem(THEME_STORAGE_KEY) === 'dark' ? 'dark' : 'light';
}

interface UiState {
  theme: ThemeMode;
  toasts: ToastMessage[];
  createSubjectOpen: boolean;
  shareSubject: Subject | null;
  joinSubjectOpen: boolean;

  toggleTheme: () => void;
  pushToast: (text: string, tone?: ToastMessage['tone']) => void;
  dismissToast: (id: string) => void;
  copyText: (label: string, value: string) => void;
  setCreateSubjectOpen: (open: boolean) => void;
  setShareSubject: (subject: Subject | null) => void;
  setJoinSubjectOpen: (open: boolean) => void;
  resetModals: () => void;
}

export const useUiStore = create<UiState>((set, get) => ({
  theme: loadInitialTheme(),
  toasts: [],
  createSubjectOpen: false,
  shareSubject: null,
  joinSubjectOpen: false,

  toggleTheme: () =>
    set((state) => ({
      theme: state.theme === 'dark' ? 'light' : 'dark',
    })),

  pushToast: (text, tone = 'success') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    set((state) => ({
      toasts: [...state.toasts.slice(-2), { id, tone, text }],
    }));
    setTimeout(() => {
      set((state) => ({
        toasts: state.toasts.filter((t) => t.id !== id),
      }));
    }, 3200);
  },

  dismissToast: (id) =>
    set((state) => ({
      toasts: state.toasts.filter((t) => t.id !== id),
    })),

  copyText: (label, value) => {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(value).catch(() => {});
    }
    get().pushToast(`${label} copied: ${value}`, 'success');
  },

  setCreateSubjectOpen: (open) => set({ createSubjectOpen: open }),
  setShareSubject: (subject) => set({ shareSubject: subject }),
  setJoinSubjectOpen: (open) => set({ joinSubjectOpen: open }),
  resetModals: () =>
    set({
      createSubjectOpen: false,
      shareSubject: null,
      joinSubjectOpen: false,
    }),
}));
