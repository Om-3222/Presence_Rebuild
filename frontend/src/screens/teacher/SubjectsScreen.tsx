import { Plus, QrCode } from 'lucide-react';
import type { Subject } from '../../types';

interface TeacherSubjectsScreenProps {
  subjects: Subject[];
  onCreateSubject: () => void;
  onShareSubject: (subject: Subject) => void;
  onOpenSubject: (subjectId: string) => void;
}

export function TeacherSubjectsScreen({
  subjects,
  onCreateSubject,
  onShareSubject,
  onOpenSubject,
}: TeacherSubjectsScreenProps) {
  return (
    <div className="animate-fade-in">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-[28px] md:text-[26px] font-bold tracking-tight text-[#161614] dark:text-[#F3F3EE]">
            Subjects
          </h1>
          <p className="mt-0.5 hidden md:block text-sm text-[#5C5D56] dark:text-[#A8AA9F]">
            Create subjects and share join links, codes, or QR with students.
          </p>
        </div>

        <button
          type="button"
          onClick={onCreateSubject}
          className="min-h-[42px] px-4 rounded-xl bg-[#20211F] text-white hover:bg-[#2D2F2B] dark:bg-[#C4F35E] dark:text-[#141513] dark:hover:bg-[#B6E74F] text-sm font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span className="md:hidden">Create</span>
          <span className="hidden md:inline">Create subject</span>
        </button>
      </div>

      {subjects.length === 0 ? (
        <div className="mt-8 p-10 rounded-2xl bg-white dark:bg-[#1B1C19] border border-[#E6E6E0] dark:border-[#2C2D28] text-center">
          <p className="text-base font-semibold text-[#161614] dark:text-[#F3F3EE]">
            No subjects yet
          </p>
          <p className="mt-1 text-sm text-[#5C5D56] dark:text-[#A8AA9F]">
            Create your first subject to generate a student joining code and QR.
          </p>
          <button
            type="button"
            onClick={onCreateSubject}
            className="mt-5 px-5 py-2.5 min-h-[42px] rounded-xl bg-[#20211F] text-white dark:bg-[#C4F35E] dark:text-[#141513] text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Create subject</span>
          </button>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-2 gap-4">
          {subjects.map((subject) => (
            <article
              key={subject.id}
              className="p-5 rounded-2xl bg-white dark:bg-[#1B1C19] border border-[#E6E6E0] dark:border-[#2C2D28] hover:border-[#20211F]/40 dark:hover:border-[#C4F35E]/50 transition-colors flex flex-col"
            >
              <button
                type="button"
                onClick={() => onOpenSubject(subject.id)}
                className="w-full text-left cursor-pointer group"
              >
                <div className="flex items-start justify-between gap-3">
                  <h2 className="text-[17px] font-bold tracking-tight text-[#161614] dark:text-[#F3F3EE] group-hover:underline underline-offset-2">
                    {subject.name}
                  </h2>
                  <span className="text-xs font-semibold text-[#161614] dark:text-[#E5E6DF] tabular-nums whitespace-nowrap shrink-0 mt-1">
                    {subject.enrolledCount} students
                  </span>
                </div>
                <p className="mt-1 font-mono text-xs text-[#5C5D56] dark:text-[#A8AA9F] tabular-nums">
                  {subject.code} · Code: {subject.joinCode}
                </p>

                {/* Attendance Bar */}
                <div className="mt-4 hidden md:block h-1.5 w-full rounded-full bg-[#EFEFEA] dark:bg-[#2A2C27] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#C4F35E]"
                    style={{ width: `${Math.min(100, Math.max(0, subject.avgAttendance))}%` }}
                  />
                </div>
              </button>

              <div className="mt-4 pt-3.5 border-t border-[#ECECE6] dark:border-[#292B26] flex items-center justify-between gap-3">
                <span className="text-xs font-medium text-[#5C5D56] dark:text-[#A8AA9F] tabular-nums">
                  <span className="md:hidden">Avg. {subject.avgAttendance}%</span>
                  <span className="hidden md:inline">Avg. attendance: {subject.avgAttendance}%</span>
                </span>
                <button
                  type="button"
                  onClick={() => onShareSubject(subject)}
                  className="px-3.5 py-2 min-h-[38px] rounded-xl border border-[#DFDFD8] dark:border-[#32342E] bg-white dark:bg-[#141513] text-xs font-semibold text-[#161614] dark:text-[#F3F3EE] hover:bg-[#F1F1EC] dark:hover:bg-[#252622] inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <QrCode className="w-3.5 h-3.5" aria-hidden="true" />
                  <span className="md:hidden">Share invite</span>
                  <span className="hidden md:inline">Share link &amp; QR</span>
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
