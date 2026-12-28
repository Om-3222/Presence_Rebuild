import { create } from 'zustand';
import {
  confirmAttendance,
  createTeacherSubject,
  getTeacherAttendanceSessions,
  getTeacherSubjectStudents,
  getTeacherSubjects,
  previewAttendance,
  previewVoiceAttendance,
} from '../api/client';
import type {
  AttendanceSession,
  ClassroomPhoto,
  ReviewDraft,
  Subject,
} from '../types';
import { computeAttendancePct, computeDraftCounts, formatShortDate } from '../utils/attendance';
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

interface TeacherState {
  subjects: Subject[];
  sessions: AttendanceSession[];
  selectedSubjectId: string;
  photos: ClassroomPhoto[];
  reviewDraft: ReviewDraft | null;

  setSelectedSubjectId: (subjectId: string) => void;
  setPhotos: (photos: ClassroomPhoto[]) => void;
  loadSubjects: (teacherName: string) => Promise<void>;
  loadSessions: () => Promise<void>;
  createSubject: (
    input: { name: string; code: string; section: string },
    teacherName: string,
  ) => Promise<Subject>;
  startReview: (input: {
    subjectId: string;
    startTimeIso: string;
    endTimeIso: string;
  }) => Promise<void>;
  startVoiceReview: (input: {
    subjectId: string;
    startTimeIso: string;
    endTimeIso: string;
    audioFile: File;
  }) => Promise<void>;
  toggleDraftStudent: (studentId: string) => void;
  resolveUnmatched: (
    faceId: string,
    action: 'assign' | 'skip',
    studentId?: string,
  ) => void;
  discardDraft: () => void;
  confirmSaveSession: () => Promise<void>;
  reset: () => void;
}

export const useTeacherStore = create<TeacherState>((set, get) => ({
  subjects: [],
  sessions: [],
  selectedSubjectId: '',
  photos: [],
  reviewDraft: null,

  setSelectedSubjectId: (subjectId) => set({ selectedSubjectId: subjectId }),
  setPhotos: (photos) => set({ photos }),

  loadSubjects: async (teacherName) => {
    const res = await getTeacherSubjects();
    const mapped = res.subjects.map((s) => mapBackendSubject(s, teacherName));

    const enriched = await Promise.all(
      mapped.map(async (subj) => {
        try {
          const studentsRes = await getTeacherSubjectStudents(Number(subj.id));
          const roster = studentsRes.students.map((st) => ({
            studentId: String(st.student_id),
            name: st.name,
            rollId: `#${st.student_id}`,
            faceVerified: true,
            attendancePct: 0,
          }));
          return {
            ...subj,
            enrolledCount: roster.length,
            roster,
          };
        } catch {
          return subj;
        }
      }),
    );

    set((state) => ({
      subjects: enriched,
      selectedSubjectId: enriched.some((s) => s.id === state.selectedSubjectId)
        ? state.selectedSubjectId
        : enriched[0]?.id ?? '',
    }));

    await get().loadSessions();
  },

  loadSessions: async () => {
    try {
      const res = await getTeacherAttendanceSessions();
      const { subjects } = get();
      const subjectMap = new Map(subjects.map((s) => [s.id, s]));

      const mappedSessions: AttendanceSession[] = res.sessions.map((item) => {
        const subjectId = String(item.subject_id);
        const subj = subjectMap.get(subjectId);
        const studentNameMap = new Map(
          (subj?.roster ?? []).map((st) => [st.studentId, st.name]),
        );

        const logs = item.attendance_logs ?? [];
        const roster = logs.map((log) => {
          const sid = String(log.student_id);
          return {
            studentId: sid,
            name: studentNameMap.get(sid) ?? `Student #${sid}`,
            rollId: `#${sid}`,
            status: log.is_present ? ('present' as const) : ('absent' as const),
          };
        });

        const presentCount = roster.filter((r) => r.status === 'present').length;
        const absentCount = roster.length - presentCount;
        const { dateLabel, isoDate } = formatShortDate(new Date(item.start_time));

        return {
          id: String(item.session_id),
          subjectId,
          subjectCode: subj?.code ?? `SUB-${subjectId}`,
          subjectName: subj?.name ?? 'Subject',
          section: subj?.section ?? 'N/A',
          dateLabel,
          isoDate,
          timeRange: formatTimeRange(item.start_time, item.end_time),
          presentCount,
          absentCount,
          totalCount: roster.length,
          photosCount: 0,
          roster,
        };
      });

      // Compute subject avgAttendance and per-student attendancePct from sessions
      const updatedSubjects = subjects.map((subj) => {
        const subjSessions = mappedSessions.filter((s) => s.subjectId === subj.id);
        const totalPresent = subjSessions.reduce((acc, s) => acc + s.presentCount, 0);
        const totalPossible = subjSessions.reduce((acc, s) => acc + s.totalCount, 0);
        const avgAttendance = computeAttendancePct(totalPresent, totalPossible);

        const updatedRoster = subj.roster.map((student) => {
          let attended = 0;
          let total = 0;
          for (const s of subjSessions) {
            const entry = s.roster.find((r) => r.studentId === student.studentId);
            if (entry) {
              total += 1;
              if (entry.status === 'present') attended += 1;
            }
          }
          return {
            ...student,
            attendancePct: computeAttendancePct(attended, total),
          };
        });

        return {
          ...subj,
          avgAttendance,
          roster: updatedRoster,
        };
      });

      set({
        sessions: mappedSessions,
        subjects: updatedSubjects,
      });
    } catch {
      // Keep existing state if sessions endpoint fails
    }
  },

  createSubject: async (input, teacherName) => {
    const created = await createTeacherSubject({
      name: input.name,
      subject_code: input.code,
      section: input.section,
    });
    const newSubject = mapBackendSubject(created, teacherName);
    set((state) => ({
      subjects: [...state.subjects, newSubject],
      selectedSubjectId: state.selectedSubjectId || newSubject.id,
    }));
    useUiStore.getState().pushToast(`Created ${newSubject.code} · ${newSubject.name}`);
    return newSubject;
  },

  startReview: async ({ subjectId, startTimeIso, endTimeIso }) => {
    const { photos } = get();
    const uploadFiles = photos
      .map((p) => p.file)
      .filter((f): f is File => Boolean(f));
    if (uploadFiles.length === 0) {
      throw new Error('Please upload or capture at least one classroom photo.');
    }

    const previewRes = await previewAttendance({
      subject_id: Number(subjectId),
      photos: uploadFiles,
    });

    const { dateLabel } = formatShortDate(new Date(startTimeIso));
    const timeRange = formatTimeRange(startTimeIso, endTimeIso);

    const entries = previewRes.preview.attendance.map((item) => ({
      studentId: String(item.student_id),
      name: item.name,
      rollId: `#${item.student_id}`,
      status: item.is_present ? ('present' as const) : ('absent' as const),
      confidence:
        item.similarity !== null ? Math.round(item.similarity * 100) : undefined,
    }));

    const unmatchedFaces = previewRes.preview.unmatched_faces.map((face) => ({
      id: `um-${face.face_id}`,
      faceId: face.face_id,
      photoIndex: face.photo_index,
      faceIndex: face.face_index,
      photoLabel: `Photo ${face.photo_index + 1} · Face ${face.face_index + 1}`,
      resolvedStatus: 'pending' as const,
    }));

    set({
      reviewDraft: {
        mode: 'face',
        subjectId: String(previewRes.subject.subject_id),
        subjectCode: previewRes.subject.subject_code,
        subjectName: previewRes.subject.name,
        section: previewRes.subject.section,
        startTimeIso,
        endTimeIso,
        dateLabel,
        timeRange,
        photos: [...photos],
        entries,
        unmatchedFaces,
        totalEnrolled: entries.length,
        totalFacesDetected: previewRes.preview.total_faces_detected,
        basePresentOffset: 0,
        baseAbsentOffset: 0,
      },
    });
  },

  startVoiceReview: async ({ subjectId, startTimeIso, endTimeIso, audioFile }) => {
    const previewRes = await previewVoiceAttendance({
      subject_id: Number(subjectId),
      audio: audioFile,
    });

    const subj = get().subjects.find((s) => s.id === subjectId);
    const { dateLabel } = formatShortDate(new Date(startTimeIso));
    const timeRange = formatTimeRange(startTimeIso, endTimeIso);

    const entries = previewRes.preview.attendance.map((item) => ({
      studentId: String(item.student_id),
      name: item.name,
      rollId: `#${item.student_id}`,
      status: item.is_present ? ('present' as const) : ('absent' as const),
      confidence:
        item.similarity !== null ? Math.round(item.similarity * 100) : undefined,
    }));

    set({
      reviewDraft: {
        mode: 'voice',
        subjectId: String(previewRes.subject.subject_id),
        subjectCode: previewRes.subject.subject_code ?? subj?.code ?? `SUB-${subjectId}`,
        subjectName:
          previewRes.subject.name ??
          previewRes.subject.subject_name ??
          subj?.name ??
          'Subject',
        section: previewRes.subject.section ?? subj?.section ?? 'N/A',
        startTimeIso,
        endTimeIso,
        dateLabel,
        timeRange,
        photos: [],
        entries,
        unmatchedFaces: [],
        totalEnrolled: entries.length,
        totalFacesDetected: 0,
        totalSegments: previewRes.preview.total_segments,
        basePresentOffset: 0,
        baseAbsentOffset: 0,
      },
    });
  },

  toggleDraftStudent: (studentId) =>
    set((state) => {
      if (!state.reviewDraft) return state;
      return {
        reviewDraft: {
          ...state.reviewDraft,
          entries: state.reviewDraft.entries.map((entry) =>
            entry.studentId === studentId
              ? {
                  ...entry,
                  status: entry.status === 'present' ? 'absent' : 'present',
                }
              : entry,
          ),
        },
      };
    }),

  resolveUnmatched: (faceId, action, studentId) => {
    set((state) => {
      if (!state.reviewDraft) return state;
      const nextFaces = state.reviewDraft.unmatchedFaces.map((face) =>
        face.id === faceId
          ? {
              ...face,
              resolvedStatus:
                action === 'assign' ? ('assigned' as const) : ('skipped' as const),
              assignedStudentId: studentId,
            }
          : face,
      );
      const nextEntries =
        action === 'assign' && studentId
          ? state.reviewDraft.entries.map((entry) =>
              entry.studentId === studentId
                ? { ...entry, status: 'present' as const }
                : entry,
            )
          : state.reviewDraft.entries;
      return {
        reviewDraft: {
          ...state.reviewDraft,
          unmatchedFaces: nextFaces,
          entries: nextEntries,
        },
      };
    });

    useUiStore
      .getState()
      .pushToast(
        action === 'assign'
          ? 'Unmatched face marked Present'
          : 'Face skipped for this session',
        'info',
      );
  },

  discardDraft: () => {
    set({ reviewDraft: null });
    useUiStore.getState().pushToast('Draft discarded', 'info');
  },

  confirmSaveSession: async () => {
    const { reviewDraft } = get();
    if (!reviewDraft) return;

    const confirmRes = await confirmAttendance({
      subject_id: Number(reviewDraft.subjectId),
      start_time: reviewDraft.startTimeIso,
      end_time: reviewDraft.endTimeIso,
      attendance: reviewDraft.entries.map((entry) => ({
        student_id: Number(entry.studentId),
        is_present: entry.status === 'present',
      })),
    });

    const counts = computeDraftCounts(
      reviewDraft.entries,
      reviewDraft.basePresentOffset,
      reviewDraft.baseAbsentOffset,
    );
    const { dateLabel, isoDate } = formatShortDate(new Date(reviewDraft.startTimeIso));

    const newSession: AttendanceSession = {
      id: String(confirmRes.session_id),
      subjectId: reviewDraft.subjectId,
      subjectCode: reviewDraft.subjectCode,
      subjectName: reviewDraft.subjectName,
      section: reviewDraft.section,
      dateLabel,
      isoDate,
      timeRange: reviewDraft.timeRange,
      presentCount: counts.present,
      absentCount: counts.absent,
      totalCount: counts.total,
      photosCount: reviewDraft.photos.length,
      roster: reviewDraft.entries,
    };

    set((state) => ({
      sessions: [newSession, ...state.sessions],
      reviewDraft: null,
      photos: [],
    }));
    useUiStore.getState().pushToast(confirmRes.message || 'Attendance saved');
    await get().loadSessions();
  },

  reset: () =>
    set({
      subjects: [],
      sessions: [],
      selectedSubjectId: '',
      photos: [],
      reviewDraft: null,
    }),
}));
